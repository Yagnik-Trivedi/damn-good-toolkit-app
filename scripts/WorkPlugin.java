package io.github.yagniktrivedi.damngoodtoolkit;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Shows running work as a notification. Without it, Android stops the app soon after it leaves the screen. */
@CapacitorPlugin(name = "Work")
public class WorkPlugin extends Plugin {

    private static final int ID = 1;
    private static final String CHANNEL = "work";
    private static boolean wanted = false;
    private static WorkService live;
    private boolean asked = false;

    private static Notification note(Context context, String title, String text, int percent) {
        Intent open = new Intent(context, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return new NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(android.R.drawable.stat_notify_sync)
            .setContentTitle(title)
            .setContentText(text)
            .setProgress(100, percent, percent < 1)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setContentIntent(PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE))
            .build();
    }

    @PluginMethod
    public void show(PluginCall call) {
        Context context = getContext();
        String title = call.getString("title", ""), text = call.getString("text", "");
        int percent = call.getInt("percent", 0);
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        try {
            if (wanted) {
                manager.notify(ID, note(context, title, text, percent));
            } else {
                if (!asked && Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                    ActivityCompat.requestPermissions(getActivity(), new String[] { Manifest.permission.POST_NOTIFICATIONS }, 7301);
                asked = true;
                if (Build.VERSION.SDK_INT >= 26) manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Work in progress", NotificationManager.IMPORTANCE_LOW));
                wanted = true;
                ContextCompat.startForegroundService(context, new Intent(context, WorkService.class).putExtra("title", title).putExtra("text", text));
            }
            call.resolve();
        } catch (RuntimeException e) {
            wanted = live != null;
            call.reject(e.getMessage()); // Android refuses to start this when the app is already off the screen
        }
    }

    @PluginMethod
    public void hide(PluginCall call) {
        finish();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        finish();
    }

    /** Android closes the app if a service stops before it has shown its notification, so a new one stops itself. */
    private static void finish() {
        wanted = false;
        if (live != null) live.stopSelf();
    }

    public static class WorkService extends Service {

        private PowerManager.WakeLock lock;

        @Override
        public int onStartCommand(Intent intent, int flags, int id) {
            ServiceCompat.startForeground(this, ID, note(this, intent.getStringExtra("title"), intent.getStringExtra("text"), 0), Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC : 0);
            live = this;
            if (!wanted) stopSelf();
            else if (lock == null) {
                lock = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "DamnGoodToolkit:work");
                lock.acquire(6 * 60 * 60 * 1000L); // the longest Android allows this kind of work
            }
            return START_NOT_STICKY;
        }

        @Override
        public void onTimeout(int id, int type) {
            finish();
        }

        @Override
        public void onDestroy() {
            if (lock != null && lock.isHeld()) lock.release();
            live = null;
        }

        @Override
        public IBinder onBind(Intent intent) {
            return null;
        }
    }
}
