package com.fongmi.android.tv.ui.activity;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.Window;
import android.view.View;
import android.webkit.*;
import android.widget.Button;
import android.widget.FrameLayout;
public class GrowthActivity extends Activity {
    private WebView web; private Button closeBtn; private boolean inSim=false;
    private static final String HOME="file:///android_asset/growth/index.html";
    private boolean allowed(String u){
        return u.startsWith("file:///android_asset/")||u.startsWith("https://musiclab.chromeexperiments.com")
        ||u.startsWith("https://quickdraw.withgoogle.com")||u.startsWith("https://www.autodraw.com")
        ||u.startsWith("https://autodraw.com")||u.startsWith("https://artsandculture.google.com");
    }
    @Override protected void onCreate(Bundle b){
        super.onCreate(b);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        if(getActionBar()!=null)getActionBar().hide();
        FrameLayout root=new FrameLayout(this);
        web=new WebView(this); web.clearCache(true);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
                String u=r.getUrl().toString();
                return !allowed(u);
            }
        });
        web.addJavascriptInterface(new Object(){
            @JavascriptInterface public void openPlayer(){runOnUiThread(()->startActivity(new Intent(GrowthActivity.this,HomeActivity.class)));}
            @JavascriptInterface public void openInApp(String url){openPlayer();}
            @JavascriptInterface public void openSim(String u){runOnUiThread(()->{
                inSim=true; closeBtn.setVisibility(View.VISIBLE); closeBtn.bringToFront();
                setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
                web.loadUrl(u.startsWith("http")?u:"file:///android_asset/growth/"+u+"?yotta=false");
            });}
            @JavascriptInterface public void setLandscape(boolean on){runOnUiThread(()->setRequestedOrientation(on?ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE:ActivityInfo.SCREEN_ORIENTATION_PORTRAIT));}
            @JavascriptInterface public void setChildLock(boolean on){}
            @JavascriptInterface public String httpGet(String url){try{
                java.net.HttpURLConnection c=(java.net.HttpURLConnection)new java.net.URL(url).openConnection();
                c.setRequestProperty("User-Agent","Mozilla/5.0"); c.setConnectTimeout(8000); c.setReadTimeout(8000);
                java.io.InputStream in=c.getInputStream(); java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();
                byte[] buf=new byte[8192]; int n; while((n=in.read(buf))>0)out.write(buf,0,n);
                return out.toString("UTF-8");}catch(Exception e){return "";}}
            @JavascriptInterface public void shareText(String t,String x){runOnUiThread(()->{
                Intent i=new Intent(Intent.ACTION_SEND); i.setType("text/plain"); i.putExtra(Intent.EXTRA_TEXT,x);
                startActivity(Intent.createChooser(i,t));});}
        },"AndroidBridge");
        FrameLayout.LayoutParams wp=new FrameLayout.LayoutParams(-1,-1); root.addView(web,wp);
        closeBtn=new Button(this); closeBtn.setText("X 返回主页  ·  build-44");
        closeBtn.setTextColor(Color.WHITE); closeBtn.setBackgroundColor(Color.rgb(229,57,53));
        closeBtn.setTextSize(18); closeBtn.setVisibility(View.GONE); closeBtn.bringToFront();
        float d=getResources().getDisplayMetrics().density;
        FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(-1,0,Gravity.TOP);
        lp.topMargin=0; root.addView(closeBtn,lp); closeBtn.setElevation(99f); closeBtn.bringToFront();
        closeBtn.setOnClickListener(v->{ if(inSim) exitSim(); else web.evaluateJavascript("if(window.goHome)goHome()",null); });
        setContentView(root);
        web.loadUrl(HOME);
    }
    private void exitSim(){
        inSim=false; closeBtn.setVisibility(View.VISIBLE);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        web.loadUrl(HOME);
    }
    @Override public void onBackPressed(){
        if(inSim){exitSim();return;}
        web.evaluateJavascript("(function(){var d=document.getElementById('detail');if(d&&!d.hidden){closeDetail();return 'closed'}return 'none'})()",
            v->{ if(!"\"closed\"".equals(v)) runOnUiThread(()->{ if(web.canGoBack())web.goBack(); else finish(); }); });
    }
}
