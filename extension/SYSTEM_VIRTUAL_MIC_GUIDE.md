# System Virtual Microphone Setup Guide

## 🎤 Perfect! You Have the Right Setup

Since you already have a **system virtual microphone** and **virtual speaker** set up, this extension will work perfectly with your configuration. Here's how to make it work:

## 🔧 **How It Works Now**

### **Your Current Setup:**
- ✅ **Virtual Microphone**: System-level virtual mic device
- ✅ **Virtual Speaker**: System-level virtual speaker device  
- ✅ **Google Meet**: Using your virtual microphone as input
- ✅ **System Audio**: Playing through your regular speakers

### **What the Extension Does:**
1. **Captures English speech** from Google Meet
2. **Translates to Hindi** using translation API
3. **Plays Hindi audio** through system speakers
4. **Your virtual microphone** captures this audio automatically
5. **Google Meet receives** the Hindi audio from your virtual mic

## 🎯 **Setup Instructions**

### **Step 1: Configure Audio Routing**
Make sure your virtual audio setup is configured to:
- **Route system audio output** → **Virtual microphone input**
- This allows the Hindi TTS audio to be captured by your virtual mic

### **Step 2: Extension Settings**
1. **Start the extension** in Google Meet
2. **Select "Virtual Mic Only"** mode (default)
   - This prevents double audio (you won't hear it twice)
   - Audio goes directly to your virtual microphone
3. **Test with a translation** to verify audio routing

### **Step 3: Google Meet Configuration**
Ensure Google Meet is using:
- **Microphone**: Your virtual microphone device
- **Speaker**: Your system speakers (not virtual speaker)

## 🎛️ **Audio Mode Options**

The extension now has three modes optimized for your setup:

### **🎤 Virtual Mic Only (Recommended)**
- Hindi audio plays through speakers
- Your virtual mic captures this audio
- Google Meet receives Hindi through virtual mic
- **No double audio issue!**

### **🔊🎤 Both Outputs**
- Hindi audio plays through speakers AND virtual mic
- May cause double audio/echo
- Use only for testing

### **🔊 Speaker Only (Test Mode)**
- Hindi audio only through speakers
- Virtual mic doesn't get audio
- Use to test if translation is working

## 🔍 **Troubleshooting**

### **Issue: "Other participants can't hear Hindi"**

**Check Your Virtual Audio Routing:**
1. **Verify virtual mic is capturing system audio**
   - Test by playing music and checking if virtual mic picks it up
2. **Check audio levels in virtual mic**
   - Make sure the Hindi TTS audio is loud enough
3. **Verify Google Meet microphone selection**
   - Ensure Meet is using your virtual microphone

**Check Extension Settings:**
1. **Use "Virtual Mic Only" mode**
2. **Check browser console** for error messages
3. **Test with manual "Send to Virtual Mic" button**

### **Issue: "I hear audio twice"**

**Solution:**
1. **Select "Virtual Mic Only" mode** in the extension
2. **Check your virtual audio routing** - avoid feedback loops
3. **Use headphones** to prevent audio feedback

### **Issue: "Translation not working"**

**Check These Steps:**
1. **Speech recognition**: Is English being captured?
2. **Translation**: Is Hindi text appearing in overlay?
3. **Text-to-speech**: Is Hindi audio playing?
4. **Virtual mic routing**: Is audio reaching your virtual mic?

## 🎯 **Perfect Configuration**

For optimal results with your virtual microphone setup:

```
Your Voice (English) → Google Meet → Extension → Hindi TTS → System Speakers → Virtual Mic → Google Meet → Other Participants (Hindi)
```

### **Extension Settings:**
- ✅ Audio Mode: "Virtual Mic Only"
- ✅ Auto-translation: Enabled
- ✅ Hindi language: Selected

### **System Audio:**
- ✅ System output routed to virtual microphone input
- ✅ Virtual microphone set as Meet microphone
- ✅ Regular speakers for system audio output

## 🚀 **Testing Steps**

1. **Start extension** in Google Meet
2. **Speak English** - watch for Hindi text in overlay
3. **Check console** for "Audio sent to virtual microphone!" message
4. **Verify virtual mic** is receiving audio (check levels)
5. **Test with another participant** or record the meeting

## 💡 **Pro Tips**

1. **Monitor virtual mic levels** to ensure audio is being captured
2. **Use "Virtual Mic Only" mode** to avoid double audio
3. **Check browser console** for detailed logging
4. **Test audio routing** outside of Meet first
5. **Adjust TTS volume** if virtual mic levels are too low/high

## ✅ **Success Indicators**

You'll know it's working when:
- ✅ Hindi text appears in translation overlay
- ✅ Console shows "Audio sent to virtual microphone!"  
- ✅ Virtual microphone shows audio activity
- ✅ Other participants hear Hindi (not English)
- ✅ No double audio for you

Your virtual microphone setup is actually the **ideal configuration** for this extension! The system-level audio routing is much more reliable than browser-based virtual microphones.

## 🆘 **Still Need Help?**

If it's still not working:
1. **Share console logs** - look for error messages
2. **Test virtual mic independently** - play music and verify it captures audio
3. **Check audio levels** - ensure Hindi TTS is loud enough
4. **Verify Meet microphone selection** - confirm it's using your virtual mic

The extension is now optimized for your exact setup! 🎉