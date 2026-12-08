/* ------------------------------------------------------------------
   i18n.js — واجهة عربي / إنجليزي. العربي هو الأصل في الكود،
   والإنجليزي بيتبني بترجمة النصوص وقت العرض.
   ------------------------------------------------------------------ */
(function () {
    'use strict';
    var KEY = 'masareef-lang';
    var AR = /[\u0600-\u06FF]/;
    var MAP = {
" ج.م": " EGP",
"المبلغ": "Amount",
"، و": ", and ",
"اتضاف ": "Added ",
" و": " and ",
"ماسمعتش حاجة. دوس على المايك تاني وقول المصروف.": "I did not hear anything. Tap the mic again and say the expense.",
"صرفت ": "Spent ",
"المصروف": "Expense",
"التصنيف": "Category",
"التاريخ": "Date",
"مصروف يومي": "Daily expense",
"التغيير عن الشهر اللي فات": "Change from last month",
" مصروف": " expense",
" مصاريف": " expenses",
"التاريخ: ": "Date: ",
" حركات": " entries",
" حركة": " entry",
"مش قادر أحفظ على الجهاز ده. يمكن التخزين مقفول في المتصفح.": "Cannot save on this device. Browser storage may be blocked.",
"% من دخلك": "% of your income",
" ج.م.": " EGP.",
"علّم كمدفوع": "Mark as paid",
"مفيش نتايج لـ «": "No results for \"",
"بعد ": "after ",
"الشهر": "Month",
"النوع": "Type",
"مدفوع": "Paid",
"فاتورة أو اشتراك": "Bill or subscription",
"أيوه": "Yes",
"لأ": "No",
"مفيش مصاريف تتصدّر لسه.": "Nothing to export yet.",
"مش قادر أنزّل الملف هنا. جرّب من كروم.": "Cannot download the file here. Try Chrome.",
"النص اتحدد — دوس نسخ من القائمة.": "Text selected — tap Copy from the menu.",
" ودخل ": " and income ",
" شهر": " months",
" التزام": " commitment",
" ميزانية": " budget",
" كانوا موجودين": " already existed",
"اتضاف: ": "Added: ",
"بقرأ الصورة…": "Reading the image…",
"بسمعك… قول المصروف.": "Listening… say the expense.",
"التسجيل قصير أوي. دوس على المايك وقول المصروف كامل.": "Recording too short. Tap the mic and say the whole expense.",
"سجّل مصروف بالصوت": "Record an expense by voice",
"احفظ المصروف": "Save expense",
" · هيتحسب ضمن الفواتير والاشتراكات": " · counts as a bill or subscription",
"اكتب مبلغ صحيح أكبر من صفر.": "Enter a valid amount greater than zero.",
"يناير": "January",
"فبراير": "February",
"مارس": "March",
"أبريل": "April",
"مايو": "May",
"يونيو": "June",
"يوليو": "July",
"أغسطس": "August",
"سبتمبر": "September",
"أكتوبر": "October",
"نوفمبر": "November",
"ديسمبر": "December",
"مفيش حركات": "No entries",
"حركة واحدة": "1 entry",
"حركتين": "2 entries",
"مش قادر أحفظ الميزانيات على الجهاز ده.": "Cannot save budgets on this device.",
"مش قادر أحفظ الالتزامات على الجهاز ده.": "Cannot save commitments on this device.",
"الشهر الحالي": "This month",
"شهر تاني": "Another month",
"من غير دخل مسجل": "no income recorded",
"لسه": "yet",
"مفيش دخل مسجل": "No income recorded",
"سجل دخلك تحت عشان نعرف الباقي معاك كام ونسبة الصرف.": "Record your income below so we can show what is left and your spending share.",
"اكتب دخلك تحت عشان نعرف الباقي معاك كام.": "Enter your income below so we can show what is left.",
"صرفت أكتر من دخلك بـ ": "You spent more than your income by ",
"فضل معاك ": "You have ",
" ج.م من ": " EGP of ",
"نتيجة واحدة": "1 result",
"نتيجتين": "2 results",
" نتايج": " results",
" نتيجة": " result",
" في كل الشهور لـ «": " across all months for \"",
"». جرّب اسم تاني أو مبلغ تاني.": "\". Try another name or amount.",
"لسه مفيش حاجة الشهر ده. اضغط المايك وقول مصروفك، أو اكتبه من الفورم.": "Nothing yet this month. Tap the mic and say your expense, or type it in the form.",
"مفيش فواتير أو اشتراكات الشهر ده.": "No bills or subscriptions this month.",
"مفيش مصاريف يومية الشهر ده.": "No daily expenses this month.",
"جدول مصاريف الشهر": "This month's expenses",
"إجراءات": "Actions",
"اضغط لتعديل المصروف": "Tap to edit the expense",
"فاتورة · اتدفعت": "Bill · paid",
"فاتورة": "Bill",
"اتدفعت": "Paid",
"تعديل": "Edit",
"متأكد؟": "Sure?",
"امسح": "Delete",
" من ": " of ",
"عدّيت الميزانية": "Over budget",
"من غير سقف": "No cap",
"اتحفظت الميزانيات.": "Budgets saved.",
"الشهر اللي فات مفيهوش مصاريف مسجلة، فمفيش مقارنة. الشهر ده ": "Last month has no recorded expenses, so there is nothing to compare. This month ",
"صرفت نفس اللي صرفته الشهر اللي فات: ": "You spent the same as last month: ",
" أكتر من الشهر اللي فات": " more than last month",
" أقل من الشهر اللي فات": " less than last month",
"الشهر ده": "This month",
"اللي فات": "Last month",
"صرفت": "Spent",
"من دخل ": "of income ",
" · فاضلك ": " · left ",
"على ": "on ",
" الشهر ده": " this month",
"أكبر تصنيف": "Top category",
"% من الصرف": "% of spending",
"أكبر مصروف": "Biggest expense",
" · يوم ": " · day ",
"مفيش شهر سابق فيه مصاريف": "No earlier month with expenses",
" · زاد": " · up",
" · قلّ": " · down",
"مصاريفك زي الشهر اللي فات تقريباً": "Your spending is about the same as last month",
"مفيش فواتير أو اشتراكات متسجلة الشهر ده": "No bills or subscriptions recorded this month",
"كل الفواتير والاشتراكات متدفعة (": "All bills and subscriptions are paid (",
"فاتورة واحدة لسه ما اتدفعتش": "1 bill not paid yet",
"فاتورتين لسه ما اتدفعوش": "2 bills not paid yet",
" فواتير لسه ما اتدفعوش": " bills not paid yet",
"الفواتير والاشتراكات": "Bills and subscriptions",
"البند": "Item",
"دخل الشهر ده": "Income this month",
"النهاردة": "Today",
"بكرة": "Tomorrow",
" أيام": " days",
" يوم": " day",
"يوم ": "day ",
" ج.م · يوم ": " EGP · day ",
" من كل شهر": " of every month",
"شيل": "Remove",
"اتشال: ": "Removed: ",
"الالتزام": "Commitment",
"اكتب اسم الالتزام الأول.": "Enter the commitment name first.",
"اكتب مبلغ أكبر من صفر.": "Enter an amount greater than zero.",
"اتحفظ، واتضاف للشهر ده: ": "Saved, and added to this month: ",
"اتحفظ: ": "Saved: ",
" هيدخل لوحده يوم ": " will be added automatically on day ",
" من كل شهر.": " of every month.",
"فاكر: ": "Reminder: ",
" ج.م ": " EGP ",
" كمان": " too",
"نسخة من بيانات مصاريف": "A copy of Masareef data",
"خدت نسخة من بياناتك.": "Your data has been copied.",
"النسخة جاهزة — لو الملف مانزلش، انسخ النص من تحت.": "The copy is ready — if the file did not download, copy the text below.",
"انسخ النص من تحت واحفظه في الملاحظات.": "Copy the text below and keep it in your notes.",
"مصاريف CSV": "Masareef CSV",
"ملف CSV جاهز.": "CSV file ready.",
"نزّل ملف CSV.": "Download the CSV file.",
"مصاريف إكسل": "Masareef Excel",
"ملف إكسل جاهز.": "Excel file ready.",
"نزّل ملف إكسل.": "Download the Excel file.",
"اتنسخ — الصقه في الملاحظات أو في التطبيق التاني.": "Copied — paste it in your notes or the other app.",
"اتنسخ — الصقه في الملاحظات.": "Copied — paste it in your notes.",
"الصق النسخة في الخانة الأول.": "Paste the copy in the box first.",
"النص ده مش نسخة من بيانات مصاريف.": "This text is not a Masareef backup.",
"كل اللي في النسخة موجود عندك بالفعل.": "Everything in the backup is already on your device.",
"النسخة فاضية مفيش فيها حاجة.": "The backup is empty.",
"الملف ده مش نسخة من بيانات مصاريف.": "This file is not a Masareef backup.",
"كل اللي في الملف موجود عندك بالفعل.": "Everything in the file is already on your device.",
"الملف فاضي مفيش فيه حاجة تتضاف.": "The file is empty, nothing to add.",
"مش قادر أقرا الملف ده.": "Cannot read this file.",
"💸 مصروف جديد": "💸 New expense",
"المبلغ: ": "Amount: ",
"الحاجة: ": "Item: ",
"التصنيف: ": "Category: ",
"النوع: فاتورة أو اشتراك": "Type: bill or subscription",
"إجمالي ": "Total ",
"المصروف اتحفظ، بس مش عارف يبعته على تليجرام. راجع التوكن في إعدادات تليجرام تحت.": "The expense was saved, but sending it to Telegram failed. Check the token in the Telegram settings below.",
"متسجل على الجهاز ده — اكتب توكن جديد لو عايز تغيّره": "Saved on this device — enter a new token to change it",
"الإرسال شغال. كل مصروف بيتحفظ هيوصلك على تليجرام عند الشات ": "Sending works. Every saved expense will reach you on Telegram at chat ",
"الصق توكن البوت هنا": "Paste the bot token here",
"الإرسال مقفول. الصق توكن البوت واضغط «احفظ وشغّل».": "Sending is off. Paste the bot token and tap “Save and start”.",
"تمام، هيبعتلك على تليجرام.": "Done, it will send to Telegram.",
"تليجرام رفض التوكن. اتأكد إنك ناسخه كامل ومفيهوش مسافة.": "Telegram rejected the token. Make sure you copied all of it with no spaces.",
"تليجرام رفض الرسالة. اتأكد من رقم الشات.": "Telegram rejected the message. Check the chat ID.",
"مش عارف يوصل لتليجرام. جرب تاني بعد شوية.": "Cannot reach Telegram. Try again in a moment.",
"الصق توكن البوت الأول.": "Paste the bot token first.",
"شكل التوكن مش مظبوط. انسخه زي ما هو من BotFather.": "The token looks wrong. Copy it exactly from BotFather.",
"رقم الشات لازم يكون أرقام بس (زي 1125425409).": "The chat ID must be digits only (like 1125425409).",
"اتربط تمام ✅\nمن دلوقتي كل مصروف هيتحفظ هيوصلك هنا.": "Connected ✅\nFrom now on every saved expense will arrive here.",
"شغّل الإرسال الأول بالتوكن.": "Start sending with the token first.",
"تجربة من تطبيق مصاريف ✅": "Test from Masareef ✅",
"الإرسال على تليجرام اتقفل.": "Telegram sending is off.",
"مصروف": "Expense",
" — عدّيت ميزانية ": " — over budget ",
" وصل ": " reached ",
"% من الميزانية": "% of the budget",
"اتمسح": "Deleted",
"بجهز القارئ أول مرة…": "Preparing the reader for the first time…",
"بنزّل بيانات العربي أول مرة (بتاخد وقت)": "Downloading Arabic data for the first time (this takes a while)",
"بجهز القارئ…": "Preparing the reader…",
"صورة فاتورة — مقدرتش أطلع المبلغ": "Bill photo — could not read the amount",
"مقدرتش أطلع المبلغ من الصورة. اكتبه بنفسك.": "Could not read the amount from the photo. Type it yourself.",
"صورة: ": "Photo: ",
"صورة فاتورة": "Bill photo",
"راجع المبلغ قبل الحفظ — الرقم ده اتقرأ من صورة.": "Check the amount before saving — this number was read from a photo.",
"مش قادر أقرا الصورة. جرب صورة أوضح أو أقرب، وتأكد إن فيه نت.": "Cannot read the image. Try a clearer or closer photo, and make sure you are online.",
"خدمة الصوت وقفت مؤقتًا. اكتب المصروف بنفسك تحت، وهترجع تشتغل لوحدها بعد منتصف الليل بتوقيت جرينتش.": "Voice is paused for now. Type the expense below; it comes back on its own after midnight UTC.",
"مش قادر أبدأ التسجيل على المتصفح ده. جرّب تكتب المصروف بنفسك تحت.": "Cannot start recording in this browser. Try typing the expense below.",
"الصوت بيتبعت للسيرفر يحوّله نص، ومش بيتخزن هناك.": "Voice is sent to the server to be turned into text, and is not stored there.",
"بفحص التسجيل…": "Checking the recording…",
"المتصفح مسجلش صوت سليم المرة دي. دوس على المايك تاني، أو اكتب المصروف بنفسك تحت.": "The browser did not record clean audio this time. Tap the mic again, or type the expense below.",
"التسجيل طويل أوي. جرّب تسجل جملة أقصر.": "Recording too long. Try a shorter sentence.",
"ببعت الصوت… بستنى النص.": "Sending the audio… waiting for the text.",
"ثانية واحدة…": "One second…",
"مش قادر أوصل لخدمة الصوت من الشبكة دي. اكتب المصروف بنفسك تحت، وجرب الصوت تاني لما النت يظبط.": "Cannot reach the voice service on this network. Type the expense below, and try voice again when the connection is better.",
"التسجيل مش مقروء. سجّل تاني وخلّي المايك قريب منك.": "The recording is unreadable. Record again with the mic close to you.",
"خدمة الصوت مشغولة دلوقتي. اكتب المصروف بنفسك تحت، وجرب الصوت تاني بعد شوية.": "The voice service is busy. Type the expense below, and try voice again shortly.",
"خدمة الصوت رفضت الطلب. اكتب المصروف بنفسك تحت.": "The voice service refused the request. Type the expense below.",
"السيرفر مش قادر يحوّل الصوت دلوقتي. جرّب تبع التسجيل تاني، أو اكتب المصروف بنفسك تحت.": "The server cannot convert the audio right now. Try recording again, or type the expense below.",
"السيرفر مسمعش كلام في التسجيل. قرّب من المايك وجرب تاني.": "The server heard no speech in the recording. Move closer to the mic and try again.",
"مش قادر أبعت التسجيل للسيرفر. اتأكد من النت وجرب تاني.": "Cannot send the recording to the server. Check your connection and try again.",
"افتح الفورم واكتبه بنفسك": "Open the form and type it yourself",
"جرّب تبع التسجيل تاني": "Try recording again",
"نزّل التطبيق وقول المصروف بصوتك من هناك": "Install the app and say the expense there",
"وقف التسجيل": "Stop recording",
"دوس على المايك تاني لو عايز توقف.": "Tap the mic again to stop.",
"مثلاً: «صرفت ٣٠٠ بنزين» أو «خمسمية أكل»": "For example: “spent 300 on petrol” or “five hundred on food”",
"وصلنا أقصى مدة… بقرأ اللي قلته.": "Maximum length reached… reading what you said.",
"سكتّ… بقرأ اللي قلته.": "You went quiet… reading what you said.",
"بطّلت التسجيل… بقرأ اللي قلته.": "Recording stopped… reading what you said.",
"بستنى النتيجة…": "Waiting for the result…",
"التسجيل ما خلصش. جرب تاني أو اكتب المصروف بنفسك تحت.": "The recording did not finish. Try again or type the expense below.",
"المتصفح مش سامح للموقع يستخدم المايك. اضغط على أيقونة الإعدادات أو علامة القفل جنب عنوان الموقع فوق، اختار «الأذونات» Permissions، فعّل «المايك» Microphone، ارجع للصفحة واعمل تحديث، وبعدين دوس على المايك تاني.": "The browser has not allowed this site to use the mic. Tap the settings icon or the padlock next to the address above, choose Permissions, turn Microphone on, come back, refresh the page, then tap the mic again.",
"المتصفح رافض المايك لأسباب أمان. اتأكد إن الموقع فاتح على https وإن إعدادات المتصفح مش ممانعة المايك.": "The browser refused the mic for security reasons. Make sure the site is open over https and that browser settings are not blocking the mic.",
"المتصفح مش لاقي مايك متاح دلوقتي، وغالبًا تطبيق تاني ماسك المايك. اقفل أي تطبيق بيستخدم المايك وجرب تاني.": "The browser cannot find an available mic right now, and another app may be holding it. Close any app using the mic and try again.",
"المايك موجود بس المتصفح مش قادر يقرأ منه، غالبًا تطبيق تاني شغال عليه. اقفله وجرب تاني.": "The mic exists but the browser cannot read from it, probably because another app is using it. Close it and try again.",
"تشغيل المايك اتلغى قبل ما يبدأ. جرب تاني.": "The mic was cancelled before it started. Try again.",
"المايك مش مطابق للمطلوب. جرب تاني أو استخدم التطبيق.": "The mic does not meet the requirement. Try again or use the app.",
"مش قادر أشغل المايك. جرب تاني، ولو نفس الحكاية حصلت استخدم التطبيق.": "Cannot start the mic. Try again, and if it keeps happening use the app.",
"الآيفون رافض المايك للموقع ده. اضغط على زر «aA» جنب العنوان، اختار «إعدادات الموقع» Website Settings، وخلي «المايك» Microphone على «اسمح» Allow، وبعدين جرّب تاني.": "The iPhone has refused the mic for this site. Tap the “aA” button next to the address, choose Website Settings, set Microphone to Allow, then try again.",
"المتصفح مش سامح للموقع يستخدم المايك. اضغط على أيقونة الإعدادات أو علامة القفل جنب عنوان الموقع، اختار «الأذونات»، فعّل «المايك»، واعمل تحديث للصفحة.": "The browser has not allowed this site to use the mic. Tap the settings icon or padlock next to the address, choose Permissions, turn Microphone on, and refresh the page.",
"خدمة التعرف على الصوت مش متاحة على الآيفون. اتأكد إن Siri و«الإملاء» شغالين من الإعدادات ← عام ← لوحة المفاتيح ← تفعيل الإملاء، وبعدين جرّب تاني.": "Speech recognition is not available on the iPhone. Make sure Siri and Dictation are on in Settings → General → Keyboard → Enable Dictation, then try again.",
"المتصفح مش سامح لخدمة التعرف على الصوت تشتغل. جرّب الصوت من التطبيق.": "The browser has not allowed speech recognition to run. Try voice from the app.",
"المتصفح بدأ التعرف بس مش قادر يوصل للمايك. غالبًا مايك تاني شغال أو إذن المايك مش متظبط للجهاز.": "The browser started recognition but cannot reach the mic. Another mic may be in use, or the mic permission is not set for this device.",
"التعرف على الصوت على الآيفون محتاج إنترنت وشغّل خدمة Siri. اتأكد من الاتصال وإن Siri شغال، وجرب تاني.": "Speech recognition on the iPhone needs a connection and Siri. Check your connection and that Siri is on, then try again.",
"خدمة التعرف على الصوت في المتصفح مش واصلة للإنترنت. التطبيق بيستخدم خدمة الصوت اللي جوه الموبايل، فجرّبه من هناك.": "The browser's speech recognition cannot reach the internet. The app uses the phone's own voice service, so try it there.",
"الآيفون مش بيدعم التعرف على العربي هنا. اتأكد إن لغة الإملاء فيها العربي، أو اكتب المصروف بنفسك تحت.": "The iPhone does not support Arabic recognition here. Make sure Arabic is among the dictation languages, or type the expense below.",
"التعرف على العربي مش متاح على الجهاز ده. جرّب الصوت من التطبيق.": "Arabic recognition is not available on this device. Try voice from the app.",
"حصلت مشكلة في التسجيل. جرب تاني أو استخدم التطبيق.": "Something went wrong with the recording. Try again or use the app.",
"الإدخال بالصوت محتاج الموقع يفتح على https. افتح اللينك المباشر للموقع وجرب تاني، أو اكتب المصروف بنفسك.": "Voice input needs the site to open over https. Open the site's direct link and try again, or type the expense yourself.",
"المتصفح ده مش بيدعم الإدخال بالصوت. جرّب Chrome على أندرويد، أو استخدم التطبيق، أو اكتب المصروف بنفسك تحت.": "This browser does not support voice input. Try Chrome on Android, use the app, or type the expense below.",
"الإدخال بالصوت على الآيفون بيشتغل في Safari بس. انت فاتح اللينك من جوه تطبيق تاني، فالتعرف على الصوت مش هيشتغل هنا. اضغط على النقط اللي فوق واختار «فتح في Safari»، أو اكتب المصروف بنفسك تحت.": "Voice input on the iPhone only works in Safari. You opened the link inside another app, so recognition will not work here. Tap the dots above and choose Open in Safari, or type the expense below.",
"لو الإدخال بالصوت مش شغال وانت فاتح التطبيق من الشاشة الرئيسية، افتح اللينك في Safari — الآيفون بيمنع الصوت جوه التطبيقات المتثبتة.": "If voice input does not work while the app is open from the home screen, open the link in Safari — the iPhone blocks voice inside installed apps.",
"المتصفح ده مش بيسمح بطلب المايك من الصفحة. جرّب الصوت من التطبيق.": "This browser does not allow the page to request the mic. Try voice from the app.",
"انت فاتح اللينك من جوه تطبيق تاني، والتطبيقات دي مش بتحفظ إذن المايك. اضغط على النقط اللي فوق واختار «فتح في Chrome»، واسمح بالمايك مرة واحدة.": "You opened the link inside another app, and those apps do not keep mic permission. Tap the dots above, choose Open in Chrome, and allow the mic once.",
"المتصفح بيسأل على المايك كل مرة. افتح اللينك في Chrome نفسه (مش من جوه واتساب ولا في تصفح خفي)، واسمح مرة واحدة — الإذن بيفضل محفوظ للموقع ده بعد كده.": "The browser asks for the mic every time. Open the link in Chrome itself (not inside WhatsApp and not in private mode) and allow it once — the permission is kept for this site after that.",
"مش قادر أشغل التعرف على الصوت على المتصفح ده. استخدم التطبيق أو اكتب المصروف بنفسك تحت.": "Cannot start speech recognition in this browser. Use the app or type the expense below.",
"محرك الصوت في المتصفح مردّش أي كلام. دوس على المايك تاني، وهسجّل الصوت وأحوّله لنص.": "The browser's speech engine returned no words. Tap the mic again and I will record the audio and turn it into text.",
"التسجيل وقف من غير ما يسمع كلام. قرّب من المايك وقول المصروف، أو جرّب الصوت من التطبيق.": "The recording stopped without hearing speech. Move closer to the mic and say the expense, or try voice from the app.",
"المتصفح مسمعش أي كلام خالص. جرّب تاني، ولو نفس الحكاية حصلت يبقى الصوت في المتصفح مش شغال عندك، وجرّبه من التطبيق.": "The browser heard nothing at all. Try again, and if it keeps happening voice in the browser is not working for you; try it from the app.",
"المايك مشغول أو مش متاح دلوقتي. جرب تاني بعد لحظة.": "The mic is busy or unavailable right now. Try again in a moment.",
"سمعت «": "I heard \"",
"» بس مالقيتش مبلغ فيها. قول مثلًا: «صرفت ٣٠٠ بنزين».": "\" but found no amount in it. Say something like: “spent 300 on petrol”.",
"بتعدّل: «": "Editing: \"",
"احفظ التعديل": "Save changes",
"اكتب اللي سمعته، أو اقفل واكتب المصروف من الفورم.": "Type what you heard, or close and enter the expense in the form.",
"مش لاقي مبلغ في الكلام ده. صحّح الكلام أو اكتب المبلغ بنفسك.": "No amount found in that text. Fix it or type the amount yourself.",
"اكتب اسم للمصروف.": "Enter a name for the expense.",
"اتعدّل": "Updated",
"الدخل لازم يكون رقم.": "Income must be a number.",
"اكتب اسم المصروف الأول.": "Enter the expense name first.",
"تراجع": "Undo",
"اتشالوا ": "Removed ",
"اتشال": "Removed",
"ملف الاستيراد مش مفهوم، مفيش حاجة اتضافت.": "The import file is not understood, nothing was added.",
" واتظبط ": " and updated ",
" من الاستيراد": " from the import",
"اتظبط ": "Updated ",
" مصروف موجود": " existing expenses",
"مفيش حاجة اتغيرت": "Nothing changed",
" مكرر": " duplicates",
"الرسالة دي اتسجلت قبل كده، مش هتتضاف تاني.": "This message was already recorded, it will not be added again.",
"الرسالة دي مش مصروف خارج، مش هتتسجل.": "This message is not an outgoing expense, it will not be recorded.",
"اتضاف من رسالة البنك: ": "Added from the bank message: ",
"مش عرفت أطلع مصروف من الرسالة دي.": "Could not read an expense from this message.",
"بحدث…": "Updating…",
"اتثبت على الشاشة الرئيسية": "Add to home screen",
"من زر المشاركة تحت: «إضافة إلى الشاشة الرئيسية»": "From the share button below: “Add to Home Screen”",
"إيجار الشقة": "Apartment rent",
"نت البيت": "Home internet",
"كهربا": "Electricity",
"نتفليكس": "Netflix",
"سوبر ماركت": "Supermarket",
"بنزين": "Petrol",
"دوا من الصيدلية": "Medicine from the pharmacy",
"قميص": "Shirt",
"قهوة مع أصحابي": "Coffee with friends",
"أوبر": "Uber",
"دخلوا لوحدهم الشهر ده: ": "Added automatically this month: ",
"، ": ", ",
"صرفت ٣٠٠ بنزين": "spent 300 on petrol",
"مصاريف الشهر": "This month's expenses",
"مصاريف": "Masareef",
"تحديث": "Refresh",
"ثبّت التطبيق": "Install the app",
"كل جنيه بيطلع منك في مكان واحد": "Every pound you spend, in one place",
"نسخة من بياناتك": "A copy of your data",
"تنزيل نسخة": "Download a copy",
"تنزيل نسخة إكسل": "Download an Excel copy",
"ديسمبر 2026": "December 2026",
"ارجع للشهر الحالي": "Back to this month",
"إجمالي اللي اتصرف في الشهر": "Total spent this month",
"ج.م": "EGP",
"الدخل": "Income",
"الباقي": "Left",
"عدد الحركات": "Entries",
"بيستخدم بس لحساب الباقي والنسبة.": "Used only to work out what is left and the share.",
"مستنية الدفع": "Waiting to be paid",
"فواتير لسه متدفعتش": "Bills not paid yet",
"0 ج.م": "0 EGP",
"قول المصروف بصوتك": "Say the expense out loud",
"صوّر الفاتورة أو اختار صورة": "Photograph the bill or pick an image",
"بسمعك…": "Listening…",
"أو اكتبه بنفسك": "or type it yourself",
"اسم المصروف": "Expense name",
"المبلغ (جنيه)": "Amount (EGP)",
"ضيف المصروف": "Add expense",
"حركات الشهر": "This month's entries",
"الجدول": "Table",
"الكل": "All",
"فواتير": "Bills",
"يومي": "Daily",
"فلوسك رايحة فين": "Where your money goes",
"التقسيم بالتصنيف": "Split by category",
"أول ما تضيف مصروف، هتشوف هنا تقسيم فلوسك على التصنيفات.": "As soon as you add an expense, you will see your spending split by category here.",
"الشهر ده مقابل اللي فات": "This month against last month",
"بتصرف أكتر ولا أقل؟": "Are you spending more or less?",
"لسه مفيش شهرين نقارن بينهم.": "There are not two months to compare yet.",
"آخر الشهر": "End of month",
"خلاصة الشهر": "Month summary",
"لسه مفيش مصاريف الشهر ده عشان نطلّع خلاصة.": "No expenses this month yet, so there is no summary.",
"سقف الشهر": "Monthly cap",
"ميزانية كل تصنيف": "Budget per category",
"حدّد سقف لكل تصنيف، وهننبّهك عند 80%.": "Set a cap for each category and we will warn you at 80%.",
"حدّد الميزانيات": "Set budgets",
"مفيش ميزانية متحددة لسه. دوس «حدّد الميزانيات» واكتب سقف كل تصنيف.": "No budgets set yet. Tap “Set budgets” and enter a cap for each category.",
"احفظ الميزانيات": "Save budgets",
"إلغاء": "Cancel",
"كل شهر": "Every month",
"الالتزامات الشهرية": "Monthly commitments",
"الإيجار والنت والاشتراكات، بتدخل لوحدها في يومها.": "Rent, internet and subscriptions, added on their own day.",
"ضيف التزام": "Add commitment",
"لسه مفيش التزامات. ضيف الإيجار أو النت وهيدخلوا لوحدهم كل شهر.": "No commitments yet. Add rent or internet and they will be added every month on their own.",
"الاسم": "Name",
"يوم الشهر": "Day of month",
"احفظ الالتزام": "Save commitment",
"تليجرام": "Telegram",
"ابعت المصاريف على تليجرام": "Send expenses to Telegram",
"كل مصروف يوصلك على تليجرام.": "Every expense reaches you on Telegram.",
"توكن البوت": "Bot token",
"رقم الشات (chat id)": "Chat ID",
"احفظ وشغّل": "Save and start",
"ابعت تجربة": "Send a test",
"اقفل الإرسال": "Turn sending off",
"نسخة احتياطية": "Backup",
"انقل بياناتك أو خد نسخة": "Move your data or take a copy",
"نسخة كاملة من بياناتك، تتفتح في أي جهاز تاني.": "A full copy of your data that opens on any other device.",
"نزّل نسخة من بياناتي": "Download my data",
"نزّل إكسل (.xlsx)": "Download Excel (.xlsx)",
"استرجع من ملف": "Restore from a file",
"ملف إكسل (.xlsx) بيفتح في إكسل أو Google Sheets، وفيه كل مصاريفك بالتواريخ والأرقام.": "An Excel file (.xlsx) that opens in Excel or Google Sheets, with all your expenses, dates and amounts.",
"التحميل مش شغال؟ انسخ النص": "Download not working? Copy the text",
"نسخة بياناتك كنص — انسخها واحفظها في الملاحظات، أو الصق نسخة قديمة هنا واسترجعها": "Your data as text — copy it and keep it in your notes, or paste an old copy here to restore it",
"انسخ النص": "Copy the text",
"استرجع من النص": "Restore from text",
"الاسترجاع بيضيف الجديد بس، ومبيمسحش حاجة عندك.": "Restoring only adds what is new; it never deletes anything you have.",
"المطور": "Developer",
"تواصل مع المطور": "Contact the developer",
"لو عندك سؤال أو اقتراح أو حاجة مش شغالة، كلمني على الرقم ده.": "If you have a question, a suggestion, or something is not working, message me on this number.",
"مصطفى حسني": "Mostafa Hosny",
"الأرقام اللي بتكتبها بتتحفظ على الجهاز ده بس، مفيش ربط بحساب بنكي. لو شغّلت تليجرام فوق، المصروف بيتبعتلك انت بس على تليجرام.": "The numbers you enter are saved on this device only, with no bank account connection. If you turn on Telegram above, the expense is sent to you alone on Telegram.",
"© 2026 مصطفى حسني — جميع الحقوق محفوظة": "© 2026 Mostafa Hosny — All rights reserved",
"الرئيسية": "Home",
"التقارير": "Reports",
"الإعدادات": "Settings",
"فهمت كده": "Got it",
"راجع قبل الحفظ": "Review before saving",
"اللي سمعته": "What I heard",
"التطبيق محتاج JavaScript شغال في المتصفح عشان يشتغل.": "The app needs JavaScript enabled in the browser to run.",
"سجّل مصاريفك بالصوت أو بالكتابة، وتابع دخلك وفواتيرك وتقسيم فلوسك على التصنيفات.": "Record expenses by voice or by typing, and keep track of your income, bills and how your money splits across categories.",
"جيب أحدث نسخة من التطبيق": "Get the latest version of the app",
"قفل التنبيه": "Dismiss",
"الشهر اللي فات": "Last month",
"الشهر الجاي": "Next month",
"ملخص الشهر": "Month summary",
"نسبة المصروف من الدخل": "Spending as a share of income",
"دخلك في الشهر ده بالجنيه": "Your income this month in EGP",
"تسجيل مصروف بالصوت": "Record an expense by voice",
"مثلاً: سوبر ماركت": "For example: supermarket",
"نوع المصروف": "Expense type",
"تصنيف المصروف": "Expense category",
"جدول المصاريف": "Expenses table",
"فلترة الجدول": "Filter the table",
"دوّر باسم أو مبلغ أو شهر": "Search by name, amount or month",
"مقارنة بالشهر اللي فات": "Compared with last month",
"مثلاً: نت البيت": "For example: home internet",
"إرسال المصاريف على تليجرام": "Send expenses to Telegram",
"نسخة احتياطية من البيانات": "Data backup",
"أقسام التطبيق": "App sections",
"مثلاً: صرفت ٣٠٠ بنزين": "For example: spent 300 on petrol",
"اللغة": "Language",
"الواجهة والصوت بيتبعوا اللغة اللي تختارها.": "The interface and voice follow the language you choose.",
"أكل وشرب": "Food & drink",
"مواصلات": "Transport",
"إيجار": "Rent",
"اشتراكات": "Subscriptions",
"صحة": "Health",
"تسوق": "Shopping",
"ترفيه": "Fun",
"تحويل لشخص": "Transfer to someone",
"أخرى": "Other",
"تثبيت التطبيق": "Install the app",
"على الآيفون": "On iPhone",
"ثبّت مصاريف على شاشتك الرئيسية": "Add Masareef to your Home screen",
"دوس مرتين وخلاص.": "Two taps and it is done.",
"انت جوه تطبيق تاني": "You are inside another app",
"افتح اللينك في Safari الأول": "Open the link in Safari first",
"المتصفح اللي فاتح بيه اللينك ده مفيهوش «إضافة إلى الشاشة الرئيسية».": "The browser you opened this link in has no Add to Home Screen.",
"في Safari، اتبع خطوتين التثبيت اللي تحت.": "Then follow the two install steps below in Safari.",
"دوس على زر «مشاركة» في شريط Safari تحت": "Tap Share in Safari's bottom bar",
"اختار «إضافة إلى الشاشة الرئيسية».": "Choose Add to Home Screen.",
"طريقة التثبيت بالتفصيل": "Full install steps",
"مشاركة": "Share",
"إضافة إلى الشاشة الرئيسية": "Add to Home Screen",
"افتح في Safari": "Open in Safari",
"خطوات التثبيت على الآيفون": "Install steps for iPhone",
"لو اللينك فاتح من واتساب أو انستجرام أو فيسبوك، مفيش «إضافة إلى الشاشة الرئيسية» جوه المتصفح ده. افتح اللينك في Safari الأول.": "If the link opened inside WhatsApp, Instagram or Facebook, that browser has no Add to Home Screen. Open it in Safari first.",
"اختار «مشاركة» من القائمة.": "Choose Share from the menu.",
"لف تحت في القائمة واختار «إضافة إلى الشاشة الرئيسية».": "Scroll down in the menu and choose Add to Home Screen.",
"دوس «إضافة»، وهتلاقي مصاريف على الشاشة الرئيسية.": "Tap Add, and Masareef will be on your Home screen.",
"على الأندرويد": "On Android",
"من قائمة المتصفح اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».": "From the browser menu choose Install app or Add to Home screen.",
"ارجع للتطبيق": "Back to the app",
"دوس على زر المشاركة": "Tap the Share button",
"في شريط Safari تحت": "in Safari’s bar below",
"فوق، واختار «فتح في Safari».": "above, then choose “Open in Safari”.",
"في Safari، اتبع خطوتين التثبيت.": "In Safari, follow the two install steps."
};
    var KEYS = Object.keys(MAP).sort(function (a, b) { return b.length - a.length; });

    function lang() {
        try {
            var v = localStorage.getItem(KEY);
            if (v === 'en' || v === 'ar') return v;
        } catch (e) { }
        return 'ar';
    }

    function tr(text) {
        var s = String(text == null ? '' : text);
        if (lang() !== 'en' || !AR.test(s)) return s;
        if (MAP[s] != null) return MAP[s];
        var core = s.trim();
        if (MAP[core] != null) {
            var lead = s.slice(0, s.length - s.replace(/^\s+/, '').length);
            var tail = s.slice(s.replace(/\s+$/, '').length);
            return lead + MAP[core] + tail;
        }
        for (var i = 0; i < KEYS.length; i++) {
            var k = KEYS[i];
            if (s.indexOf(k) !== -1) s = s.split(k).join(MAP[k]);
        }
        return s;
    }

    var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, PRE: 1, CODE: 1 };

    function isUser(node) {
        var el = node.nodeType === 1 ? node : node.parentNode;
        while (el && el.nodeType === 1) {
            if (el.hasAttribute && el.hasAttribute('data-user')) return true;
            el = el.parentNode;
        }
        return false;
    }

    function one(node) {
        if (!node || node.nodeType !== 3) return;
        var p = node.parentNode;
        if (!p || SKIP[p.nodeName]) return;
        var v = node.nodeValue;
        if (!v || !AR.test(v) || isUser(node)) return;
        var t = tr(v);
        if (t !== v) node.nodeValue = t;
    }

    function tree(root) {
        if (!root || lang() !== 'en') return;
        if (root.nodeType === 3) { one(root); return; }
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        var n;
        while ((n = walker.nextNode())) one(n);
        attrs(root);
    }

    var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
    function attrs(root) {
        if (!root || !root.querySelectorAll) return;
        var list = root.querySelectorAll('[placeholder],[title],[aria-label],[alt]');
        for (var i = 0; i < list.length; i++) {
            var el = list[i];
            if (isUser(el)) continue;
            for (var a = 0; a < ATTRS.length; a++) {
                var v = el.getAttribute(ATTRS[a]);
                if (v && AR.test(v)) {
                    var t = tr(v);
                    if (t !== v) el.setAttribute(ATTRS[a], t);
                }
            }
        }
    }

    var queue = [], scheduled = false;
    function flush() {
        scheduled = false;
        var items = queue;
        queue = [];
        for (var i = 0; i < items.length; i++) {
            if (items[i].nodeType === 3) one(items[i]);
            else tree(items[i]);
        }
    }
    function enqueue(node) {
        if (!node) return;
        queue.push(node);
        if (!scheduled) {
            scheduled = true;
            if (window.requestAnimationFrame) window.requestAnimationFrame(flush);
            else setTimeout(flush, 16);
        }
    }

    function setDir(l) {
        document.documentElement.lang = l;
        document.documentElement.dir = l === 'en' ? 'ltr' : 'rtl';
    }

    function setLang(l) {
        l = l === 'en' ? 'en' : 'ar';
        try { localStorage.setItem(KEY, l); } catch (e) { }
        setDir(l);
        location.reload();
    }

    var observer = null;
    function boot() {
        var l = lang();
        setDir(l);
        if (l !== 'en') return;
        tree(document.body);
        if (observer || !window.MutationObserver) return;
        observer = new MutationObserver(function (muts) {
            for (var i = 0; i < muts.length; i++) {
                var m = muts[i];
                if (m.type === 'characterData') enqueue(m.target);
                else if (m.type === 'childList') {
                    for (var j = 0; j < m.addedNodes.length; j++) enqueue(m.addedNodes[j]);
                } else if (m.type === 'attributes') enqueue(m.target);
            }
        });
        observer.observe(document.body, {
            childList: true, subtree: true, characterData: true,
            attributes: true, attributeFilter: ATTRS
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    window.MasareefI18n = {
        lang: lang,
        tr: tr,
        setLang: setLang,
        apply: function () { tree(document.body); }
    };
})();
