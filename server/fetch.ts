// Fetches public files for the "Save from a link" tool, without letting anyone reach private networks through us.
import { lookup as dnsLookup } from 'node:dns'
import http, { type IncomingMessage } from 'node:http'
import https from 'node:https'
import { BlockList, isIP, type LookupFunction } from 'node:net'

/** An error whose message is safe to show to the user. */
export class LinkError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

const blocked4 = new BlockList()
for (const range of [
  '0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.0.0.0/24', '192.0.2.0/24', '192.88.99.0/24',
  '192.168.0.0/16', '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24', '224.0.0.0/4', '240.0.0.0/4',
]) {
  const [net, bits] = range.split('/')
  blocked4.addSubnet(net, Number(bits))
}
// Only 2000::/3 is public. These parts of it can wrap private IPv4 addresses or are reserved.
const public6 = new BlockList()
public6.addSubnet('2000::', 3, 'ipv6')
const blocked6 = new BlockList()
for (const [net, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]] as const) blocked6.addSubnet(net, bits, 'ipv6')

export function isPublic(ip: string): boolean {
  const version = isIP(ip)
  if (version === 4) return !blocked4.check(ip)
  return version === 6 && public6.check(ip, 'ipv6') && !blocked6.check(ip, 'ipv6')
}

export interface FetchOptions {
  /** Tests only. */
  allowPrivate?: boolean
  signal?: AbortSignal
}

const PRIVATE = 'That link does not lead to a public website.'

/** Checking inside the lookup means the address we approve is exactly the one we connect to. */
export const guardedLookup = (allowPrivate = false): LookupFunction => (name, options, done) =>
  dnsLookup(name, { ...options, all: true }, (error, found) => {
    if (error) return done(error, '', 0)
    if (!allowPrivate && !found.every((a) => isPublic(a.address))) return done(new LinkError(PRIVATE), '', 0)
    if (options.all) return done(null, found)
    done(null, found[0].address, found[0].family)
  })

function request(url: URL, { allowPrivate, signal }: FetchOptions): Promise<IncomingMessage> {
  if (!['http:', 'https:'].includes(url.protocol)) throw new LinkError('Only links that start with http or https work.')
  if (!allowPrivate && url.port) throw new LinkError(PRIVATE)
  const host = url.hostname.replace(/^\[|\]$/g, '')
  // Node skips the lookup below when the link already holds an address, so check that case here.
  if (!allowPrivate && isIP(host) && !isPublic(host)) throw new LinkError(PRIVATE)
  return new Promise((resolve, reject) => {
    const req = (url.protocol === 'https:' ? https : http).get(url, {
      signal,
      timeout: 15_000,
      headers: { 'user-agent': 'DamnGoodToolkit/1.0', accept: '*/*', 'accept-encoding': 'identity' },
      lookup: guardedLookup(allowPrivate),
    })
    req.on('response', resolve)
    req.on('timeout', () => req.destroy(new LinkError('That website took too long to answer.', 504)))
    req.on('error', (e) => reject(e instanceof LinkError || e.name === 'AbortError' ? e : new LinkError('That website could not be reached.', 502)))
  })
}

/** Opens a public link, checking every redirect again. */
export async function open(link: string, options: FetchOptions = {}): Promise<{ url: URL; response: IncomingMessage }> {
  if (!URL.canParse(link)) throw new LinkError('That does not look like a link.')
  let url = new URL(link)
  for (let hops = 0; hops < 6; hops++) {
    const response = await request(url, options)
    const status = response.statusCode ?? 0
    if (status >= 300 && status < 400 && response.headers.location) {
      response.destroy()
      if (!URL.canParse(response.headers.location, url)) break
      url = new URL(response.headers.location, url)
      continue
    }
    if (status === 200) return { url, response }
    response.destroy()
    if ([401, 403].includes(status)) throw new LinkError('That website does not allow this file to be downloaded.', 403)
    throw new LinkError(status === 404 ? 'Nothing was found at that link.' : `That website answered with an error (${status}).`, 502)
  }
  throw new LinkError('That link redirects too many times.', 502)
}
