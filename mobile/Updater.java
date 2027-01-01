package com.crysre.goals;

import android.app.Activity;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.Arrays;
import org.json.*;

public final class Updater {
    private static final String API = "https://api.github.com/repos/crysre/goals/releases/latest";
    private final Activity activity;
    private final WebView web;
    private final PackageInfo installed;
    private final SharedPreferences prefs;
    private JSONObject asset;
    private String tag;
    private boolean busy;
    private boolean waiting;

    Updater(Activity activity, WebView web) {
        this.activity=activity;
        this.web=web;
        prefs=activity.getSharedPreferences("updates",0);
        try {
            installed=activity.getPackageManager().getPackageInfo(activity.getPackageName(),PackageManager.GET_SIGNATURES);
        } catch (PackageManager.NameNotFoundException e) { throw new IllegalStateException(e); }
    }

    @JavascriptInterface public String version() { return installed.versionName; }

    private void send(String state,String detail) {
        String json = JSONObject.quote(state)+","+JSONObject.quote(detail);
        activity.runOnUiThread(()->{
            if (!activity.isDestroyed()) web.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('goals-update',{detail:["+json+"]}))",null);
        });
    }

    static boolean newer(String version,String current) {
        if (!version.matches("[0-9]{1,6}([.][0-9]{1,6}){1,2}")) return false;
        String[] a=version.split("[.]"), b=current.split("[.]");
        for(int i=0;i<3;i++) {
            int left=i<a.length?Integer.parseInt(a[i]):0;
            int right=i<b.length?Integer.parseInt(b[i]):0;
            if (left!=right) return left>right;
        }
        return false;
    }

    private static HttpURLConnection connect(String address) throws IOException {
        URL url=new URL(address);
        for(int i=0;i<5;i++) {
            String host=url.getHost();
            if (!"https".equals(url.getProtocol()) || !(host.equals("api.github.com") ||
                host.equals("github.com") || host.equals("release-assets.githubusercontent.com") ||
                host.equals("objects.githubusercontent.com"))) throw new IOException();
            HttpURLConnection c=(HttpURLConnection)url.openConnection();
            c.setInstanceFollowRedirects(false);
            c.setRequestProperty("User-Agent","Goals-Android");
            c.setConnectTimeout(12000);
            c.setReadTimeout(20000);
            c.setUseCaches(false);
            int code=c.getResponseCode();
            if(code==200) return c;
            String next=c.getHeaderField("Location");
            c.disconnect();
            if (code<300 || code>=400 || next==null) throw new IOException();
            url=new URL(url,next);
        }
        throw new IOException();
    }

    @JavascriptInterface public synchronized void check(boolean manual) {
        long elapsed=System.currentTimeMillis()-prefs.getLong("checked",0);
        if (busy || waiting || (!manual && elapsed>=0 && elapsed<86400000L)) return;
        busy=true;
        if(manual) send("checking","");
        new Thread(()->{
            try {
                HttpURLConnection c=connect(API);
                ByteArrayOutputStream data=new ByteArrayOutputStream();
                try(InputStream in=c.getInputStream()) {
                    byte[] buf=new byte[8192];
                    int n;
                    while((n=in.read(buf))!=-1) {
                        if(data.size()+n>1048576) throw new IOException();
                        data.write(buf,0,n);
                    }
                } finally {c.disconnect();}
                JSONObject release=new JSONObject(data.toString("UTF-8"));
                tag=release.getString("tag_name");
                asset=null;
                if(!tag.matches("v[0-9]{1,6}([.][0-9]{1,6}){1,2}")) throw new IOException();
                if(newer(tag.substring(1),version())) {
                    JSONArray files=release.getJSONArray("assets");
                    for(int i=0;i<files.length();i++) {
                        JSONObject f=files.getJSONObject(i);
                        if("Goals.apk".equals(f.getString("name")) && f.optString("digest").matches("sha256:[a-f0-9]{64}")
                            && f.getLong("size")>0 && f.getLong("size")<=104857600L) asset=f;
                    }
                    if(asset==null) throw new IOException();
                    send("available",tag+"\n"+release.optString("body","").split("SHA-256")[0].trim());
                } else if(manual) send("current",version());
                prefs.edit().putLong("checked",System.currentTimeMillis()).apply();
            } catch(Exception e) {
                if(manual) send("error","Could not check GitHub. Check your connection and try again.");
            } finally { synchronized(this){busy=false;} }
        }).start();
    }

    @JavascriptInterface public synchronized void update() {
        if(asset==null || busy || waiting) return;
        if(!activity.getPackageManager().canRequestPackageInstalls()) {
            waiting=true;
            activity.runOnUiThread(()->{
                try {
                    activity.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:"+installed.packageName)),3);
                } catch(Exception e) { permissionResult(); }
            });
        } else download();
    }

    synchronized void permissionResult() {
        if(!waiting) return;
        waiting=false;
        if(activity.getPackageManager().canRequestPackageInstalls()) download();
        else send("error","Allow installation from Goals in Android settings to update.");
    }

    private void download() {
        busy=true;
        send("progress","0");
        new Thread(()->{
            File file=UpdateProvider.apk(activity);
            try {
                int total=asset.getInt("size");
                MessageDigest digest=MessageDigest.getInstance("SHA-256");
                HttpURLConnection c=connect("https://github.com/crysre/goals/releases/download/"+tag+"/Goals.apk");
                try(InputStream in=c.getInputStream(); FileOutputStream out=new FileOutputStream(file)) {
                    byte[] buffer=new byte[32768];
                    int n,count=0,last=0;
                    while((n=in.read(buffer))!=-1) {
                        count+=n;
                        if(count>total) throw new IOException();
                        out.write(buffer,0,n);
                        digest.update(buffer,0,n);
                        int percent=(int)(count*100L/total);
                        if(percent>last) {send("progress",String.valueOf(percent));last=percent;}
                    }
                    if(count!=total) throw new IOException();
                } finally { c.disconnect(); }
                StringBuilder hex=new StringBuilder("sha256:");
                for(byte b:digest.digest()) hex.append(String.format("%02x",b & 255));
                if(!hex.toString().equals(asset.getString("digest"))) throw new IOException();
                PackageInfo apk=activity.getPackageManager().getPackageArchiveInfo(file.getAbsolutePath(),PackageManager.GET_SIGNATURES);
                if(apk==null || !installed.packageName.equals(apk.packageName) || apk.versionCode<=installed.versionCode ||
                   !tag.equals("v"+apk.versionName) || installed.signatures==null || installed.signatures.length==0 ||
                   !Arrays.equals(apk.signatures,installed.signatures)) throw new IOException();
                activity.runOnUiThread(()->{
                    try {
                        activity.startActivity(new Intent(Intent.ACTION_VIEW)
                            .setDataAndType(UpdateProvider.URI,UpdateProvider.MIME)
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                        send("installer","");
                    } catch(Exception e) {send("error","Could not open the Android installer.");}
                });
            } catch(Exception e) {
                file.delete();
                send("error","Could not download or verify the update. Your app is unchanged.");
            } finally {synchronized(this){busy=false;}}
        }).start();
    }
}
