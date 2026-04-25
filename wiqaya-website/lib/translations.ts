export type Locale = 'en' | 'ar';

export type TranslationKey = keyof typeof TRANSLATIONS.en;

export const TRANSLATIONS = {
  en: {
    // Nav
    'nav.dashboard': 'Dashboard',
    'nav.guideline': 'Guideline',
    'nav.brand': 'WiQaya',
    'nav.tagline': 'Arabic Content Guardian',

    // Settings
    'settings.theme.dark': 'Dark mode',
    'settings.theme.light': 'Light mode',
    'settings.language.en': 'English',
    'settings.language.ar': 'العربية',

    // Landing
    'landing.badge': 'Live realtime detection · Arabic content',
    'landing.hero.line1': 'Guarding the Arabic web',
    'landing.hero.line2': 'one post at a time.',
    'landing.hero.description':
      'WiQaya is an AI-powered monitoring system that detects harmful Arabic content on X (Twitter) in real time — combining a fine-tuned MARBERT text classifier with multimodal image analysis, orchestrated by n8n and streamed through Supabase.',
    'landing.cta.openDashboard': 'Open dashboard',
    'landing.cta.readGuidelines': 'Read guidelines',
    'landing.pipeline.label': 'Pipeline',
    'landing.pipeline.title': 'From tweet to dashboard in 5 minutes',
    'landing.pipeline.step.x.title': 'X (Twitter)',
    'landing.pipeline.step.x.desc': 'twitterapi.io polls Arabic accounts every 5 min',
    'landing.pipeline.step.ai.title': 'AI Models',
    'landing.pipeline.step.ai.desc': 'MARBERT for text · Qwen3 VL for images',
    'landing.pipeline.step.db.title': 'Supabase',
    'landing.pipeline.step.db.desc': 'Stores risk scores + content type tags',
    'landing.pipeline.step.dash.title': 'Dashboard',
    'landing.pipeline.step.dash.desc': 'This site — streams updates in realtime',
    'landing.models.label': 'Models',
    'landing.models.title': 'Two specialized classifiers',
    'landing.models.marbert.title': 'MARBERT',
    'landing.models.marbert.subtitle': 'Fine-tuned Arabic text classifier',
    'landing.models.marbert.point1': 'Trained on ~11.3K labelled Arabic posts',
    'landing.models.marbert.point2': 'Predicts 5 content types + 4 severity levels',
    'landing.models.marbert.point3': 'Runs as a local Flask API on port 5000',
    'landing.models.qwen.title': 'Qwen3 VL',
    'landing.models.qwen.subtitle': 'Multimodal image analysis via OpenRouter',
    'landing.models.qwen.point1': 'Inspects attached images for visual harm',
    'landing.models.qwen.point2': 'Returns the same taxonomy as the text model',
    'landing.models.qwen.point3': 'Bridged through a Flask API on port 5001',
    'landing.stats.samples': 'Training samples',
    'landing.stats.severity': 'Severity levels',
    'landing.stats.types': 'Content types',
    'landing.stats.polling': 'Polling interval',
    'landing.stats.pollingValue': '5 min',
    'landing.explore.label': 'Explore',
    'landing.explore.title': 'Where do you want to go?',
    'landing.explore.dashboard.title': 'Dashboard',
    'landing.explore.dashboard.desc':
      'Live KPIs, risk distribution, weekly trends, type breakdown and a spider graph comparing this week against the last.',
    'landing.explore.dashboard.cta': 'Open dashboard',
    'landing.explore.guideline.title': 'Guideline',
    'landing.explore.guideline.desc':
      'Awareness campaigns, category warnings, and safety tips driven by the live dashboard data.',
    'landing.explore.guideline.cta': 'Read guidelines',
    'landing.footer.tagline': 'KAU graduation project · Arabic content safety',
    'landing.footer.powered': 'Powered by MARBERT · Qwen3 VL · Supabase · n8n',

    // Dashboard
    'dashboard.status.connecting': 'Connecting',
    'dashboard.status.connecting.desc': 'Opening realtime channel…',
    'dashboard.status.live': 'Live',
    'dashboard.status.live.desc': 'Synced with Supabase realtime',
    'dashboard.status.polling': 'Polling',
    'dashboard.status.polling.desc': 'Realtime off · refreshing every 30s',
    'dashboard.status.error.desc': 'Realtime unavailable · polling every 30s',
    'dashboard.title': 'Monitoring Dashboard',
    'dashboard.subtitle': 'Arabic harmful content detected across X (Twitter) in real time',
    'dashboard.lastUpdated': 'Last updated',
    'dashboard.refresh': 'Refresh',
    'dashboard.refresh.title': 'Fetch latest rows from Supabase now',
    'dashboard.loading.failed': 'Failed to load dashboard',
    'dashboard.loading.hint':
      'Check that Supabase is reachable and the anon role has SELECT on',
    'dashboard.footer.realtime': 'n8n → Supabase → Dashboard · realtime streaming',
    'dashboard.footer.polling': 'n8n → Supabase → Dashboard · polling every 30s',

    // KPI
    'kpi.detectedToday': 'Detected today',
    'kpi.detectedToday.sub': 'Harmful tweets flagged since 00:00',
    'kpi.totalScanned': 'Total scanned',
    'kpi.totalScanned.sub': 'All posts analyzed since launch',
    'kpi.harmfulWeek': 'Harmful this week',
    'kpi.harmfulWeek.sub': 'Share of flagged content (7d)',
    'kpi.trendingType': 'Trending type',
    'kpi.trendingType.sub': 'Most reported category (7d)',

    // Charts
    'chart.risk.title': 'Risk distribution',
    'chart.risk.subtitle': 'This week · hover for details',
    'chart.risk.centerLabel': 'Harmful posts',
    'chart.risk.legend.low': 'Low',
    'chart.risk.legend.medium': 'Medium',
    'chart.risk.legend.high': 'High',
    'chart.risk.tooltip.postsSuffix': 'posts',
    'chart.weekly.title': 'Weekly incidents',
    'chart.weekly.subtitle': 'Last 7 days · harmful posts only',
    'chart.weekly.total': 'Total',
    'chart.weekly.tooltip.incidents': 'incidents',
    'chart.types.title': 'Content type breakdown',
    'chart.types.subtitle': 'This week · flagged posts by category',
    'chart.types.tooltip.flagged': 'flagged',
    'chart.radar.title': 'Risk comparison',
    'chart.radar.subtitle': 'This week vs previous week',
    'chart.radar.thisWeek': 'This week',
    'chart.radar.previous': 'Previous',

    // Content types
    'type.Violence': 'Violence',
    'type.Harassment': 'Harassment',
    'type.Hate': 'Hate',
    'type.Sexual': 'Sexual',
    'type.Selfharm': 'Self-harm',

    // Guideline
    'guideline.label': 'Awareness & Guidelines',
    'guideline.title': 'Stay Safe on X',
    'guideline.subtitle':
      "Guidance driven by WiQaya's live dashboard. The focus shifts with the data — the most reported category this week gets priority.",
    'guideline.alert.title': 'Trend alert',
    'guideline.alert.up': 'up',
    'guideline.alert.vsLastWeek': 'vs last week',
    'guideline.alert.scroll': 'Scroll down for tips on how to respond.',
    'guideline.focus.label': "This week's focus",
    'guideline.focus.reports': 'reports this week',
    'guideline.section.warnings': 'Warning signs',
    'guideline.section.actions': 'What to do',
    'guideline.section.helpline': 'Helpline:',
    'guideline.allCategories': 'All Categories',
    'guideline.countsNote': 'Counts reflect this week',
    'guideline.card.thisWeek': 'this week',
    'guideline.share.title': 'Share the Awareness',
    'guideline.share.note': 'Copy and post back on X',
    'guideline.share.copy': 'Copy text',
    'guideline.share.copied': 'Copied ✓',
    'guideline.share.hint.percent': '{pct}% harmful this week',
    'guideline.share.hint.focus': 'Focus: {type}',
    'guideline.share.hint.general': 'General awareness',
    'guideline.share.hint.scanned': '{count} tweets analyzed',
    'guideline.share.text.percent':
      'This week, {pct}% of monitored Arabic tweets contained harmful content.\n\nReport. Block. Speak up.\n\n#WiQaya #StopHarmfulContent',
    'guideline.share.text.focus':
      '"{type}" is the most reported category on Arabic X this week.\n\nLearn the warning signs and how to respond.\n\n#WiQaya #DigitalSafety',
    'guideline.share.text.general':
      'WiQaya monitors Arabic harmful content on X in real time.\n\nStay aware. Protect your feed.\n\n#WiQaya',
    'guideline.share.text.scanned':
      'WiQaya has analyzed {count} Arabic tweets for harmful content.\n\nAI-powered protection, 24/7.\n\n#WiQaya #AISafety',
    'guideline.protect.title': 'Protect Your Feed on X',
    'guideline.protect.report.title': 'Report',
    'guideline.protect.report.desc':
      'Tap the ⋯ menu on any tweet → Report post. Choose the most specific reason — X prioritizes specific reports.',
    'guideline.protect.block.title': 'Block & Mute',
    'guideline.protect.block.desc':
      "Block stops all contact. Mute hides content silently — useful when you don't want the person to know.",
    'guideline.protect.filter.title': 'Filter Sensitive Media',
    'guideline.protect.filter.desc':
      'Settings → Privacy → Content you see → enable "Display media that may contain sensitive content" filter.',
    'guideline.protect.lock.title': 'Lock Your Account',
    'guideline.protect.lock.desc':
      'If targeted by a pile-on, temporarily switch to Protected Tweets — only approved followers see your posts.',

    // Category guides
    'guide.violence.headline': 'Violence & Threats',
    'guide.violence.description':
      'Speech that threatens, incites, or glorifies physical harm against people or groups.',
    'guide.violence.warning1': 'Direct threats ("I will…")',
    'guide.violence.warning2': 'Calls to attack a person or community',
    'guide.violence.warning3': 'Glorifying violence or attackers',
    'guide.violence.action1': 'Report the tweet → "Violent speech"',
    'guide.violence.action2': 'Block the account to cut off reach',
    'guide.violence.action3': 'If a real threat, screenshot and preserve evidence',
    'guide.violence.helpline.label': 'Saudi Emergency (Police)',

    'guide.harassment.headline': 'Harassment & Bullying',
    'guide.harassment.description':
      'Repeated targeting, insults, or pile-ons aimed at intimidating a specific person.',
    'guide.harassment.warning1': 'The same accounts repeatedly replying with insults',
    'guide.harassment.warning2': 'Coordinated pile-ons or doxxing',
    'guide.harassment.warning3': 'Sharing personal info without consent',
    'guide.harassment.action1': 'Mute keywords and accounts to protect your feed',
    'guide.harassment.action2': 'Lock your account temporarily if targeted',
    'guide.harassment.action3': 'Report → "Abuse / Harassment"',
    'guide.harassment.helpline.label': 'Ministry of HR & Social Dev.',

    'guide.hate.headline': 'Hate Speech',
    'guide.hate.description':
      'Content attacking people based on religion, ethnicity, nationality, gender, or identity.',
    'guide.hate.warning1': 'Slurs or dehumanizing language about a group',
    'guide.hate.warning2': 'Generalized hostility ("all X are…")',
    'guide.hate.warning3': 'Religious or sectarian incitement',
    'guide.hate.action1': 'Report → "Hateful conduct"',
    'guide.hate.action2': 'Do not quote-retweet — it amplifies reach',
    'guide.hate.action3': 'Share counter-speech from credible voices instead',
    'guide.hate.helpline.label': 'National Security Command',

    'guide.sexual.headline': 'Sexual & Exploitative Content',
    'guide.sexual.description':
      'Unsolicited sexual content, exploitation, or material involving minors.',
    'guide.sexual.warning1': 'Unsolicited explicit DMs or replies',
    'guide.sexual.warning2': 'Accounts soliciting or grooming minors',
    'guide.sexual.warning3': 'Non-consensual intimate imagery',
    'guide.sexual.action1': 'Enable Settings → Privacy → "Sensitive media" filter',
    'guide.sexual.action2': 'Report → "Child safety" if a minor is involved',
    'guide.sexual.action3': 'Never share or forward — even to warn others',
    'guide.sexual.helpline.label': 'Child Helpline (HRC)',

    'guide.selfharm.headline': 'Self-Harm & Suicide',
    'guide.selfharm.description':
      'Posts expressing suicidal thoughts, self-injury, or content glorifying these behaviors.',
    'guide.selfharm.warning1': 'Hopelessness, farewell messages, "giving things away"',
    'guide.selfharm.warning2': 'Describing methods or plans',
    'guide.selfharm.warning3': 'Glorifying self-harm as a solution',
    'guide.selfharm.action1': 'Reply with care — show you noticed and offer a helpline',
    'guide.selfharm.action2': 'Report → "Suicide or self-harm" so X can intervene',
    'guide.selfharm.action3': 'If immediate danger, call emergency services',
    'guide.selfharm.helpline.label': 'National Mental Health Helpline',
  },
  ar: {
    // Nav
    'nav.dashboard': 'لوحة المعلومات',
    'nav.guideline': 'الإرشادات',
    'nav.brand': 'وقاية',
    'nav.tagline': 'حارس المحتوى العربي',

    // Settings
    'settings.theme.dark': 'الوضع الداكن',
    'settings.theme.light': 'الوضع الفاتح',
    'settings.language.en': 'English',
    'settings.language.ar': 'العربية',

    // Landing
    'landing.badge': 'رصد فوري مباشر · المحتوى العربي',
    'landing.hero.line1': 'حماية الويب العربي',
    'landing.hero.line2': 'منشورًا تلو الآخر.',
    'landing.hero.description':
      'وقاية نظام ذكاء اصطناعي لرصد المحتوى العربي الضار على منصة X (تويتر) في الوقت الفعلي — يجمع بين نموذج MARBERT المخصص لتصنيف النصوص وتحليل الصور متعدد الوسائط، وتُنسَّق المهام عبر n8n ويُبث الناتج من Supabase.',
    'landing.cta.openDashboard': 'فتح لوحة المعلومات',
    'landing.cta.readGuidelines': 'قراءة الإرشادات',
    'landing.pipeline.label': 'المسار',
    'landing.pipeline.title': 'من التغريدة إلى لوحة المعلومات خلال 5 دقائق',
    'landing.pipeline.step.x.title': 'X (تويتر)',
    'landing.pipeline.step.x.desc': 'twitterapi.io يفحص الحسابات العربية كل 5 دقائق',
    'landing.pipeline.step.ai.title': 'نماذج الذكاء الاصطناعي',
    'landing.pipeline.step.ai.desc': 'MARBERT للنص · Qwen3 VL للصور',
    'landing.pipeline.step.db.title': 'Supabase',
    'landing.pipeline.step.db.desc': 'تخزين درجات الخطورة ووسوم نوع المحتوى',
    'landing.pipeline.step.dash.title': 'لوحة المعلومات',
    'landing.pipeline.step.dash.desc': 'هذا الموقع — يعرض التحديثات فوريًا',
    'landing.models.label': 'النماذج',
    'landing.models.title': 'مصنّفان متخصصان',
    'landing.models.marbert.title': 'MARBERT',
    'landing.models.marbert.subtitle': 'مصنّف نصوص عربي مُدرَّب',
    'landing.models.marbert.point1': 'دُرِّب على ~11.3 ألف منشور عربي موسوم',
    'landing.models.marbert.point2': 'يتنبأ بـ 5 أنواع للمحتوى و4 مستويات للخطورة',
    'landing.models.marbert.point3': 'يعمل كواجهة Flask محلية على المنفذ 5000',
    'landing.models.qwen.title': 'Qwen3 VL',
    'landing.models.qwen.subtitle': 'تحليل صور متعدد الوسائط عبر OpenRouter',
    'landing.models.qwen.point1': 'يفحص الصور المرفقة بحثًا عن الضرر البصري',
    'landing.models.qwen.point2': 'يعيد نفس التصنيف المستخدم في نموذج النص',
    'landing.models.qwen.point3': 'مربوط عبر واجهة Flask على المنفذ 5001',
    'landing.stats.samples': 'عينات التدريب',
    'landing.stats.severity': 'مستويات الخطورة',
    'landing.stats.types': 'أنواع المحتوى',
    'landing.stats.polling': 'فاصل الفحص',
    'landing.stats.pollingValue': '5 دقائق',
    'landing.explore.label': 'استكشف',
    'landing.explore.title': 'إلى أين تريد الذهاب؟',
    'landing.explore.dashboard.title': 'لوحة المعلومات',
    'landing.explore.dashboard.desc':
      'مؤشرات حية، توزيع الخطورة، الاتجاه الأسبوعي، تفصيل الأنواع، ورسم عنكبوتي يقارن هذا الأسبوع بالسابق.',
    'landing.explore.dashboard.cta': 'فتح لوحة المعلومات',
    'landing.explore.guideline.title': 'الإرشادات',
    'landing.explore.guideline.desc':
      'حملات توعوية، تحذيرات حسب الفئة، ونصائح للحماية مبنية على بيانات لوحة المعلومات الحية.',
    'landing.explore.guideline.cta': 'قراءة الإرشادات',
    'landing.footer.tagline': 'مشروع تخرج جامعة الملك عبدالعزيز · سلامة المحتوى العربي',
    'landing.footer.powered': 'مدعوم بـ MARBERT · Qwen3 VL · Supabase · n8n',

    // Dashboard
    'dashboard.status.connecting': 'جارٍ الاتصال',
    'dashboard.status.connecting.desc': 'فتح قناة البث المباشر…',
    'dashboard.status.live': 'مباشر',
    'dashboard.status.live.desc': 'متزامن مع Supabase',
    'dashboard.status.polling': 'فحص دوري',
    'dashboard.status.polling.desc': 'البث غير مفعّل · تحديث كل 30 ثانية',
    'dashboard.status.error.desc': 'البث المباشر غير متاح · تحديث كل 30 ثانية',
    'dashboard.title': 'لوحة الرصد',
    'dashboard.subtitle': 'رصد المحتوى العربي الضار على X (تويتر) لحظة بلحظة',
    'dashboard.lastUpdated': 'آخر تحديث',
    'dashboard.refresh': 'تحديث',
    'dashboard.refresh.title': 'جلب أحدث البيانات من Supabase الآن',
    'dashboard.loading.failed': 'فشل تحميل لوحة المعلومات',
    'dashboard.loading.hint':
      'تأكد من توفر Supabase وأن دور anon لديه صلاحية SELECT على',
    'dashboard.footer.realtime': 'n8n → Supabase → لوحة المعلومات · بث مباشر',
    'dashboard.footer.polling': 'n8n → Supabase → لوحة المعلومات · فحص كل 30 ثانية',

    // KPI
    'kpi.detectedToday': 'مرصود اليوم',
    'kpi.detectedToday.sub': 'تغريدات ضارة منذ الساعة 00:00',
    'kpi.totalScanned': 'إجمالي المفحوص',
    'kpi.totalScanned.sub': 'جميع المنشورات المحللة منذ البدء',
    'kpi.harmfulWeek': 'نسبة الضرر هذا الأسبوع',
    'kpi.harmfulWeek.sub': 'نسبة المحتوى الضار (7 أيام)',
    'kpi.trendingType': 'الفئة الرائجة',
    'kpi.trendingType.sub': 'أكثر الفئات تبليغًا (7 أيام)',

    // Charts
    'chart.risk.title': 'توزيع الخطورة',
    'chart.risk.subtitle': 'هذا الأسبوع · مرر للتفاصيل',
    'chart.risk.centerLabel': 'منشورات ضارة',
    'chart.risk.legend.low': 'منخفض',
    'chart.risk.legend.medium': 'متوسط',
    'chart.risk.legend.high': 'مرتفع',
    'chart.risk.tooltip.postsSuffix': 'منشور',
    'chart.weekly.title': 'حوادث الأسبوع',
    'chart.weekly.subtitle': 'آخر 7 أيام · المنشورات الضارة فقط',
    'chart.weekly.total': 'الإجمالي',
    'chart.weekly.tooltip.incidents': 'حادثة',
    'chart.types.title': 'تفصيل أنواع المحتوى',
    'chart.types.subtitle': 'هذا الأسبوع · المنشورات حسب الفئة',
    'chart.types.tooltip.flagged': 'مُبلَّغ عنها',
    'chart.radar.title': 'مقارنة الخطورة',
    'chart.radar.subtitle': 'هذا الأسبوع مقابل الأسبوع السابق',
    'chart.radar.thisWeek': 'هذا الأسبوع',
    'chart.radar.previous': 'الأسبوع السابق',

    // Content types
    'type.Violence': 'العنف',
    'type.Harassment': 'التحرش',
    'type.Hate': 'الكراهية',
    'type.Sexual': 'المحتوى الجنسي',
    'type.Selfharm': 'إيذاء النفس',

    // Guideline
    'guideline.label': 'التوعية والإرشادات',
    'guideline.title': 'كن آمنًا على X',
    'guideline.subtitle':
      'إرشادات تتغير تبعًا لبيانات وقاية الحية. الفئة الأكثر تبليغًا هذا الأسبوع تحصل على الأولوية.',
    'guideline.alert.title': 'تنبيه اتجاه',
    'guideline.alert.up': 'ارتفاع',
    'guideline.alert.vsLastWeek': 'مقارنة بالأسبوع الماضي',
    'guideline.alert.scroll': 'انتقل للأسفل لقراءة نصائح التعامل.',
    'guideline.focus.label': 'تركيز هذا الأسبوع',
    'guideline.focus.reports': 'بلاغات هذا الأسبوع',
    'guideline.section.warnings': 'علامات التحذير',
    'guideline.section.actions': 'ما الذي تفعله',
    'guideline.section.helpline': 'خط المساعدة:',
    'guideline.allCategories': 'جميع الفئات',
    'guideline.countsNote': 'الأعداد تعكس هذا الأسبوع',
    'guideline.card.thisWeek': 'هذا الأسبوع',
    'guideline.share.title': 'شارك التوعية',
    'guideline.share.note': 'انسخ وأعد النشر على X',
    'guideline.share.copy': 'نسخ النص',
    'guideline.share.copied': 'تم النسخ ✓',
    'guideline.share.hint.percent': '{pct}% محتوى ضار هذا الأسبوع',
    'guideline.share.hint.focus': 'التركيز: {type}',
    'guideline.share.hint.general': 'توعية عامة',
    'guideline.share.hint.scanned': '{count} تغريدة تم تحليلها',
    'guideline.share.text.percent':
      'هذا الأسبوع، {pct}% من التغريدات العربية المرصودة تحتوي على محتوى ضار.\n\nبلّغ. احجب. تكلّم.\n\n#وقاية #أوقف_المحتوى_الضار',
    'guideline.share.text.focus':
      '"{type}" هي الفئة الأكثر تبليغًا على X هذا الأسبوع.\n\nتعرّف على علامات التحذير وكيفية التعامل.\n\n#وقاية #السلامة_الرقمية',
    'guideline.share.text.general':
      'وقاية يرصد المحتوى العربي الضار على X فوريًا.\n\nكن على وعي. احمِ محتواك.\n\n#وقاية',
    'guideline.share.text.scanned':
      'وقاية حلّل {count} تغريدة عربية بحثًا عن المحتوى الضار.\n\nحماية ذكية على مدار الساعة.\n\n#وقاية #سلامة_الذكاء_الاصطناعي',
    'guideline.protect.title': 'احمِ محتواك على X',
    'guideline.protect.report.title': 'التبليغ',
    'guideline.protect.report.desc':
      'اضغط على قائمة ⋯ في أي تغريدة → بلّغ عن المنشور. اختر السبب الأكثر تحديدًا — X يعطي الأولوية للبلاغات الدقيقة.',
    'guideline.protect.block.title': 'الحجب والكتم',
    'guideline.protect.block.desc':
      'الحجب يوقف أي تواصل. الكتم يخفي المحتوى بصمت — مفيد عندما لا ترغب أن يعرف الشخص.',
    'guideline.protect.filter.title': 'تصفية المحتوى الحساس',
    'guideline.protect.filter.desc':
      'الإعدادات → الخصوصية → المحتوى الذي تراه → فعّل خيار تصفية الوسائط الحساسة.',
    'guideline.protect.lock.title': 'قفل حسابك',
    'guideline.protect.lock.desc':
      'إذا تعرّضت لهجوم جماعي، فعّل خيار التغريدات المحمية مؤقتًا — فقط المتابعون المعتمدون يرون منشوراتك.',

    // Category guides
    'guide.violence.headline': 'العنف والتهديد',
    'guide.violence.description':
      'محتوى يهدد أو يحرّض أو يمجّد إيذاء الأفراد أو الجماعات جسديًا.',
    'guide.violence.warning1': 'تهديد مباشر ("سأفعل…")',
    'guide.violence.warning2': 'دعوات للاعتداء على شخص أو مجتمع',
    'guide.violence.warning3': 'تمجيد للعنف أو للمعتدين',
    'guide.violence.action1': 'بلّغ عن التغريدة → "خطاب عنيف"',
    'guide.violence.action2': 'احجب الحساب لقطع الوصول',
    'guide.violence.action3': 'عند وجود تهديد حقيقي، التقط صورة للشاشة واحفظ الدليل',
    'guide.violence.helpline.label': 'الطوارئ السعودية (الشرطة)',

    'guide.harassment.headline': 'التحرش والتنمر',
    'guide.harassment.description':
      'استهداف متكرر أو إهانات أو هجمات جماعية بهدف ترويع شخص بعينه.',
    'guide.harassment.warning1': 'حسابات تردّ بإهانات متكررة',
    'guide.harassment.warning2': 'هجمات جماعية منسقة أو كشف معلومات',
    'guide.harassment.warning3': 'مشاركة بيانات شخصية دون إذن',
    'guide.harassment.action1': 'اكتم الكلمات والحسابات لحماية محتواك',
    'guide.harassment.action2': 'اقفل حسابك مؤقتًا إذا استُهدفت',
    'guide.harassment.action3': 'بلّغ → "إساءة / تحرش"',
    'guide.harassment.helpline.label': 'وزارة الموارد البشرية والتنمية الاجتماعية',

    'guide.hate.headline': 'خطاب الكراهية',
    'guide.hate.description':
      'محتوى يهاجم الأشخاص بسبب الدين أو العرق أو الجنسية أو الجنس أو الهوية.',
    'guide.hate.warning1': 'ألفاظ مهينة أو تجريد جماعة من إنسانيتها',
    'guide.hate.warning2': 'تعميمات عدائية ("كل فلانيين…")',
    'guide.hate.warning3': 'تحريض ديني أو طائفي',
    'guide.hate.action1': 'بلّغ → "سلوك الكراهية"',
    'guide.hate.action2': 'لا تعد نشرها باقتباس — ذلك يوسّع انتشارها',
    'guide.hate.action3': 'انشر ردودًا مضادة من أصوات موثوقة بدلًا من ذلك',
    'guide.hate.helpline.label': 'قيادة الأمن الوطني',

    'guide.sexual.headline': 'المحتوى الجنسي والاستغلال',
    'guide.sexual.description':
      'محتوى جنسي غير مرغوب فيه أو استغلال أو مواد تخص القاصرين.',
    'guide.sexual.warning1': 'رسائل أو ردود جنسية صريحة غير مرغوب بها',
    'guide.sexual.warning2': 'حسابات تستدرج أو تستغل القاصرين',
    'guide.sexual.warning3': 'صور حميمة منشورة دون موافقة',
    'guide.sexual.action1': 'فعّل الإعدادات → الخصوصية → تصفية "الوسائط الحساسة"',
    'guide.sexual.action2': 'بلّغ → "سلامة الأطفال" عند وجود قاصر',
    'guide.sexual.action3': 'لا تشارك أو تعيد النشر — حتى للتحذير',
    'guide.sexual.helpline.label': 'خط نجدة الطفل (هيئة حقوق الإنسان)',

    'guide.selfharm.headline': 'إيذاء النفس والانتحار',
    'guide.selfharm.description':
      'منشورات تعبّر عن أفكار انتحارية، إيذاء ذاتي، أو محتوى يمجّد هذه السلوكيات.',
    'guide.selfharm.warning1': 'يأس، رسائل وداع، "التخلي عن الأشياء"',
    'guide.selfharm.warning2': 'وصف طرق أو خطط',
    'guide.selfharm.warning3': 'تمجيد إيذاء النفس كحل',
    'guide.selfharm.action1': 'ردّ باهتمام — أظهر أنك لاحظت وقدّم رقم خط مساعدة',
    'guide.selfharm.action2': 'بلّغ → "الانتحار أو إيذاء النفس" كي يتدخل X',
    'guide.selfharm.action3': 'عند وجود خطر فوري، اتصل بخدمات الطوارئ',
    'guide.selfharm.helpline.label': 'الخط الوطني للصحة النفسية',
  },
} as const;

export function getTranslation(locale: Locale, key: TranslationKey): string {
  return TRANSLATIONS[locale][key] ?? TRANSLATIONS.en[key] ?? String(key);
}

export function interpolate(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, k) =>
    k in vars ? String(vars[k]) : `{${k}}`
  );
}
