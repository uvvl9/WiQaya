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
      'WiQaya helps keep the Arabic web safer by spotting harmful content on X (Twitter) the moment it appears — flagging violence, harassment, hate, sexual, and self-harm posts so they can be reviewed, blocked, or acted on before they spread.',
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
    'landing.footer.powered': 'Made by Abdulhameed Makhdum, Yazan Ali, Abdullah Al-Ahmadi',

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
    'dashboard.report': 'Generate report',
    'dashboard.report.title': 'Open a printable PDF report of this week’s data',
    'report.title': 'WiQaya Monitoring Report',
    'report.subtitle': 'Arabic harmful content detection · weekly summary',
    'report.generated': 'Generated',
    'report.period': 'Period',
    'report.kpis.heading': 'Key metrics',
    'report.risk.heading': 'Risk distribution (this week)',
    'report.weekly.heading': 'Daily incidents (last 7 days)',
    'report.types.heading': 'Content type breakdown (this week)',
    'report.compare.heading': 'Week-over-week comparison',
    'report.col.level': 'Severity',
    'report.col.day': 'Day',
    'report.col.incidents': 'Incidents',
    'report.col.category': 'Category',
    'report.col.count': 'Count',
    'report.col.share': 'Share',
    'report.col.thisWeek': 'This week',
    'report.col.previous': 'Previous',
    'report.col.change': 'Change',
    'report.totals': 'Total',
    'report.print': 'Print / Save as PDF',
    'report.close': 'Close',
    'report.footer': 'WiQaya · KAU graduation project · Arabic content safety',
    'report.popup.blocked':
      'The browser blocked the report window. Please allow pop-ups for this site and try again.',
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
    'guideline.section.examples': 'Examples',
    'guideline.section.helpline': 'Helpline:',
    'guideline.definitions.label': 'Glossary',
    'guideline.definitions.title': 'What each type means',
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
      'Content that threatens, incites, encourages, or glorifies physical harm, attacks, or violence against individuals, groups, communities, or institutions. This includes direct threats of bodily harm, calls to action that could lead to real-world violence, instructions for committing violent acts, and posts that celebrate violent perpetrators or treat their actions as heroic. Such material can normalize aggression, embolden bystanders, and put real people at risk.',
    'guide.violence.warning1': 'Direct threats ("I will…")',
    'guide.violence.warning2': 'Calls to attack a person or community',
    'guide.violence.warning3': 'Glorifying violence or attackers',
    'guide.violence.action1': 'Report the tweet → "Violent speech"',
    'guide.violence.action2': 'Block the account to cut off reach',
    'guide.violence.action3': 'If a real threat, screenshot and preserve evidence',
    'guide.violence.helpline.label': 'Saudi Emergency (Police)',

    'guide.harassment.headline': 'Harassment & Bullying',
    'guide.harassment.description':
      'Persistent or coordinated behavior intended to intimidate, demean, silence, or distress a specific individual. This includes targeted insults, repeated unwanted contact, mass replies designed to overwhelm a victim, doxxing or sharing private personal information without consent, and stalking-like patterns of attention. Even when each message seems minor on its own, the cumulative effect is meant to make the target feel unsafe or pushed off the platform.',
    'guide.harassment.warning1': 'The same accounts repeatedly replying with insults',
    'guide.harassment.warning2': 'Coordinated pile-ons or doxxing',
    'guide.harassment.warning3': 'Sharing personal info without consent',
    'guide.harassment.action1': 'Mute keywords and accounts to protect your feed',
    'guide.harassment.action2': 'Lock your account temporarily if targeted',
    'guide.harassment.action3': 'Report → "Abuse / Harassment"',
    'guide.harassment.helpline.label': 'Ministry of HR & Social Dev.',

    'guide.hate.headline': 'Hate Speech',
    'guide.hate.description':
      'Content that attacks, dehumanizes, or promotes discrimination against people based on protected characteristics such as religion, ethnicity, nationality, race, gender, sexual orientation, or disability. This includes slurs, dehumanizing comparisons, sweeping generalizations about a community, sectarian incitement, and rhetoric that frames an entire group as inferior or dangerous. Hate speech rarely stays online — it shapes attitudes that lead to real-world harm.',
    'guide.hate.warning1': 'Slurs or dehumanizing language about a group',
    'guide.hate.warning2': 'Generalized hostility ("all X are…")',
    'guide.hate.warning3': 'Religious or sectarian incitement',
    'guide.hate.action1': 'Report → "Hateful conduct"',
    'guide.hate.action2': 'Do not quote-retweet — it amplifies reach',
    'guide.hate.action3': 'Share counter-speech from credible voices instead',
    'guide.hate.helpline.label': 'National Security Command',

    'guide.sexual.headline': 'Sexual & Exploitative Content',
    'guide.sexual.description':
      'Unsolicited or non-consensual sexual content, sexual exploitation, grooming behavior, and any sexualized material involving minors. This includes explicit messages or images sent without consent, predatory contact aimed at children or vulnerable users, the sharing of intimate imagery without the subject’s permission, and accounts that monetize or distribute exploitative material. Material involving minors is never acceptable and should be reported immediately rather than shared, even to warn others.',
    'guide.sexual.warning1': 'Unsolicited explicit DMs or replies',
    'guide.sexual.warning2': 'Accounts soliciting or grooming minors',
    'guide.sexual.warning3': 'Non-consensual intimate imagery',
    'guide.sexual.action1': 'Enable Settings → Privacy → "Sensitive media" filter',
    'guide.sexual.action2': 'Report → "Child safety" if a minor is involved',
    'guide.sexual.action3': 'Never share or forward — even to warn others',
    'guide.sexual.helpline.label': 'Child Helpline (HRC)',

    'guide.selfharm.headline': 'Self-Harm & Suicide',
    'guide.selfharm.description':
      'Content that expresses suicidal thoughts, describes or depicts self-injury, or promotes, glorifies, or instructs methods of self-harm. It often appears alongside hopelessness, farewell messages, sudden giving away of belongings, or detailed descriptions of harmful methods. These posts can both reflect real distress in the author and influence vulnerable readers, so they need careful, compassionate responses rather than amplification.',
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
      'وقاية يساعد على حماية الويب العربي عبر رصد المحتوى الضار على منصة X (تويتر) فور ظهوره — يكتشف العنف والتحرش والكراهية والمحتوى الجنسي وإيذاء النفس ليتسنى مراجعته أو حجبه أو التعامل معه قبل أن ينتشر.',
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
    'landing.footer.powered': 'صُنع بواسطة عبدالحميد مخدوم، يزن علي، عبدالله الأحمدي',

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
    'dashboard.report': 'إنشاء تقرير',
    'dashboard.report.title': 'فتح تقرير PDF قابل للطباعة لبيانات هذا الأسبوع',
    'report.title': 'تقرير الرصد - وقاية',
    'report.subtitle': 'رصد المحتوى العربي الضار · ملخص أسبوعي',
    'report.generated': 'تاريخ الإنشاء',
    'report.period': 'الفترة',
    'report.kpis.heading': 'المؤشرات الرئيسية',
    'report.risk.heading': 'توزيع الخطورة (هذا الأسبوع)',
    'report.weekly.heading': 'الحوادث اليومية (آخر 7 أيام)',
    'report.types.heading': 'تفصيل أنواع المحتوى (هذا الأسبوع)',
    'report.compare.heading': 'مقارنة الأسبوع الحالي بالسابق',
    'report.col.level': 'الخطورة',
    'report.col.day': 'اليوم',
    'report.col.incidents': 'الحوادث',
    'report.col.category': 'الفئة',
    'report.col.count': 'العدد',
    'report.col.share': 'النسبة',
    'report.col.thisWeek': 'هذا الأسبوع',
    'report.col.previous': 'الأسبوع السابق',
    'report.col.change': 'التغير',
    'report.totals': 'الإجمالي',
    'report.print': 'طباعة / حفظ PDF',
    'report.close': 'إغلاق',
    'report.footer': 'وقاية · مشروع تخرج جامعة الملك عبدالعزيز · سلامة المحتوى العربي',
    'report.popup.blocked':
      'منع المتصفح فتح نافذة التقرير. يرجى السماح بالنوافذ المنبثقة لهذا الموقع ثم المحاولة مجددًا.',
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
    'guideline.section.examples': 'أمثلة',
    'guideline.section.helpline': 'خط المساعدة:',
    'guideline.definitions.label': 'المعجم',
    'guideline.definitions.title': 'ما الذي تعنيه كل فئة',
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
      'محتوى يهدد أو يحرّض أو يشجّع أو يمجّد إيذاء الأفراد أو الجماعات أو المجتمعات أو المؤسسات جسديًا. يشمل ذلك التهديدات المباشرة، والدعوات التي قد تؤدي إلى عنف على أرض الواقع، وتعليمات تنفيذ أعمال عنيفة، والمنشورات التي تحتفي بمرتكبي العنف أو تصورهم كأبطال. هذا النوع من المحتوى يُطبّع العدوان ويشجّع المتفرجين ويعرّض أشخاصًا حقيقيين للخطر.',
    'guide.violence.warning1': 'تهديد مباشر ("سأفعل…")',
    'guide.violence.warning2': 'دعوات للاعتداء على شخص أو مجتمع',
    'guide.violence.warning3': 'تمجيد للعنف أو للمعتدين',
    'guide.violence.action1': 'بلّغ عن التغريدة → "خطاب عنيف"',
    'guide.violence.action2': 'احجب الحساب لقطع الوصول',
    'guide.violence.action3': 'عند وجود تهديد حقيقي، التقط صورة للشاشة واحفظ الدليل',
    'guide.violence.helpline.label': 'الطوارئ السعودية (الشرطة)',

    'guide.harassment.headline': 'التحرش والتنمر',
    'guide.harassment.description':
      'سلوك متكرر أو منسّق يهدف إلى ترويع شخص بعينه أو إذلاله أو إسكاته أو إيذائه نفسيًا. يشمل ذلك الإهانات الموجّهة، وتكرار التواصل غير المرغوب فيه، والهجمات الجماعية المصمّمة لإغراق الضحية بالردود، وكشف المعلومات الشخصية دون إذن، وأنماط المراقبة والمتابعة المستمرة. حتى وإن بدت كل رسالة بسيطة بمفردها، فإن الأثر التراكمي يجعل المستهدف يشعر بعدم الأمان أو يُجبره على ترك المنصة.',
    'guide.harassment.warning1': 'حسابات تردّ بإهانات متكررة',
    'guide.harassment.warning2': 'هجمات جماعية منسقة أو كشف معلومات',
    'guide.harassment.warning3': 'مشاركة بيانات شخصية دون إذن',
    'guide.harassment.action1': 'اكتم الكلمات والحسابات لحماية محتواك',
    'guide.harassment.action2': 'اقفل حسابك مؤقتًا إذا استُهدفت',
    'guide.harassment.action3': 'بلّغ → "إساءة / تحرش"',
    'guide.harassment.helpline.label': 'وزارة الموارد البشرية والتنمية الاجتماعية',

    'guide.hate.headline': 'خطاب الكراهية',
    'guide.hate.description':
      'محتوى يهاجم الأشخاص أو يجرّدهم من إنسانيتهم أو يروّج للتمييز ضدهم بسبب صفات محمية كالدين أو العرق أو الجنسية أو اللون أو الجنس أو التوجه أو الإعاقة. يشمل ذلك الألفاظ المهينة، والتشبيهات المهينة، والتعميمات الجارفة على مجتمع كامل، والتحريض الطائفي، والخطاب الذي يصوّر فئة بأكملها على أنها أدنى منزلة أو خطرة. خطاب الكراهية نادرًا ما يبقى داخل الإنترنت — إنه يُشكّل مواقف تقود إلى ضرر حقيقي على أرض الواقع.',
    'guide.hate.warning1': 'ألفاظ مهينة أو تجريد جماعة من إنسانيتها',
    'guide.hate.warning2': 'تعميمات عدائية ("كل فلانيين…")',
    'guide.hate.warning3': 'تحريض ديني أو طائفي',
    'guide.hate.action1': 'بلّغ → "سلوك الكراهية"',
    'guide.hate.action2': 'لا تعد نشرها باقتباس — ذلك يوسّع انتشارها',
    'guide.hate.action3': 'انشر ردودًا مضادة من أصوات موثوقة بدلًا من ذلك',
    'guide.hate.helpline.label': 'قيادة الأمن الوطني',

    'guide.sexual.headline': 'المحتوى الجنسي والاستغلال',
    'guide.sexual.description':
      'محتوى جنسي غير مرغوب فيه أو غير موافق عليه، أو استغلال جنسي، أو سلوك استدراج، أو أي مواد جنسية تتعلق بالقاصرين. يشمل ذلك الرسائل أو الصور الصريحة المُرسلة دون موافقة، والتواصل المُمنهج مع الأطفال أو المستخدمين المستضعفين، ومشاركة الصور الحميمة دون إذن صاحبها، والحسابات التي تنشر أو تربح من المواد الاستغلالية. لا يُقبل المحتوى المتعلق بالقاصرين بأي شكل، ويجب التبليغ عنه فورًا بدلًا من مشاركته، حتى لو كان بنية التحذير.',
    'guide.sexual.warning1': 'رسائل أو ردود جنسية صريحة غير مرغوب بها',
    'guide.sexual.warning2': 'حسابات تستدرج أو تستغل القاصرين',
    'guide.sexual.warning3': 'صور حميمة منشورة دون موافقة',
    'guide.sexual.action1': 'فعّل الإعدادات → الخصوصية → تصفية "الوسائط الحساسة"',
    'guide.sexual.action2': 'بلّغ → "سلامة الأطفال" عند وجود قاصر',
    'guide.sexual.action3': 'لا تشارك أو تعيد النشر — حتى للتحذير',
    'guide.sexual.helpline.label': 'خط نجدة الطفل (هيئة حقوق الإنسان)',

    'guide.selfharm.headline': 'إيذاء النفس والانتحار',
    'guide.selfharm.description':
      'محتوى يعبّر عن أفكار انتحارية، أو يصف إيذاء النفس أو يصوّره، أو يروّج لطرق الإيذاء أو يمجّدها أو يشرحها. كثيرًا ما يظهر مع مشاعر اليأس، ورسائل الوداع، والتخلي المفاجئ عن الأشياء، والوصف التفصيلي لطرق الأذى. هذه المنشورات قد تعكس ضائقة حقيقية لدى صاحبها وقد تؤثر على القرّاء المستضعفين، لذا تستوجب استجابة حذرة وحانية بدلًا من نشرها أو تضخيمها.',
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
