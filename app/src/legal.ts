// Legal texts bundled with the app so the About screen works offline.
// Full canonical copies also live in the repo root:
//   LICENSE, PRIVACY.md, TERMS.md, TRADEMARK.md
import { BRAND } from "./branding";

export const LICENSE_SHORT_EN =
  `${BRAND.appName} ${BRAND.version} — ${BRAND.licenseId}. ` +
  `Copyright ${BRAND.copyrightYear} ${BRAND.author} (${BRAND.email}). ` +
  `All rights reserved. See the License tab for the full text.`;

export const LICENSE_SHORT_AR =
  `${BRAND.appName} ${BRAND.version} — جميع الحقوق محفوظة. ` +
  `حقوق النشر © ${BRAND.copyrightYear} ${BRAND.author} (${BRAND.email}). ` +
  `اطّلع على تبويب الترخيص للنص الكامل.`;

export const LICENSE_TEXT_EN = `Robo-H End-User License (Proprietary — All Rights Reserved)
Version 1.0 — Effective 2026
Copyright (c) ${BRAND.copyrightYear} ${BRAND.author} <${BRAND.email}>. All rights reserved.

1. Ownership. Robo-H, including its source code, binaries, icons,
   documentation, templates, and the "Robo-H" name and logo, is the
   exclusive property of ${BRAND.author}. No ownership is transferred
   by this license.

2. License grant. The copyright holder grants you a non-exclusive,
   non-transferable, revocable license to install and use Robo-H for
   your own testing and automation work on any number of your devices.

3. Restrictions. You may not, without prior written permission from
   ${BRAND.author} (${BRAND.email}):
   (a) sell, sublicense, rent, lease, or redistribute Robo-H or any
       substantial part of it;
   (b) remove or alter copyright, trademark, or "All rights reserved"
       notices;
   (c) misrepresent authorship or pass Robo-H off as your own product;
   (d) use the Robo-H name, logo, or branding on a competing or
       derivative product (see TRADEMARK.md).

4. Templates and output. Project templates scaffolded by Robo-H and
   test artifacts you create with it are yours. This license covers
   the Robo-H application itself, not the tests you write.

5. Third-party components. Robo-H builds on open-source software
   (Tauri, React, Robot Framework, and others). Their licenses apply
   to those components only and are listed under About → Credits.

6. No warranty. Robo-H is provided "AS IS", without warranty of any
   kind, express or implied, including merchantability, fitness for a
   particular purpose, and non-infringement. You run tests at your own
   risk; always review commands before executing them against real systems.

7. Limitation of liability. To the maximum extent permitted by law,
   ${BRAND.author} is not liable for any indirect, incidental,
   special, consequential, or punitive damages, or any loss of data,
   profits, or business, arising from the use of Robo-H.

8. Termination. This license terminates automatically if you breach
   it. Upon termination you must stop using and delete copies of Robo-H.

9. Contact. For licensing, permission, or business inquiries:
   ${BRAND.author} <${BRAND.email}>.

All rights reserved.`;

export const LICENSE_TEXT_AR = `رخصة استخدام Robo-H (خاصة — جميع الحقوق محفوظة)
الإصدار 1.0 — سارية من 2026
حقوق النشر © ${BRAND.copyrightYear} ${BRAND.author} <${BRAND.email}>. جميع الحقوق محفوظة.

1. الملكية. تطبيق Robo-H — بما فيه الكود والمخرجات والأيقونات
   والتوثيق والقوالب واسم "Robo-H" وشعاره — ملك حصري لـ ${BRAND.author}،
   ولا تنتقل إليك أي ملكية بهذه الرخصة.

2. منح الاستخدام. يمنحك صاحب الحق رخصة غير حصرية وغير قابلة للتحويل
   وقابلة للإلغاء لتثبيت Robo-H واستخدامه في أعمال الاختبار والأتمتة
   الخاصة بك على أي عدد من أجهزتك.

3. القيود. لا يجوز دون إذن كتابي مسبق من ${BRAND.author} (${BRAND.email}):
   (أ) بيع التطبيق أو تأجيره أو إعادة توزيعه أو ترخيصه للغير؛
   (ب) إزالة أو تغيير إشعارات حقوق النشر أو العلامات التجارية؛
   (ج) ادعاء ملكية التطبيق أو نسبه لنفسك؛
   (د) استخدام اسم أو شعار Robo-H على منتج منافس أو مشتق (راجع TRADEMARK.md).

4. القوالب والمخرجات. القوالب التي ينشئها التطبيق وملفات الاختبار
   التي تكتبها ملك لك. هذه الرخصة تغطي تطبيق Robo-H نفسه وليس اختباراتك.

5. مكونات الغير. يعتمد التطبيق على برمجيات مفتوحة المصدر
   (Tauri وReact وRobot Framework وغيرها)، وتطبق رخصها على تلك
   المكونات فقط، وهي مذكورة في حول ← الشكر والتقدير.

6. بلا ضمان. يُقدَّم التطبيق "كما هو" دون أي ضمان صريح أو ضمني،
   بما فيه القابلية للتسويق والملاءمة لغرض معين وعدم التعدي.
   تشغيل الاختبارات مسؤوليتك؛ راجع الأوامر دائمًا قبل تنفيذها على أنظمة حقيقية.

7. تحديد المسؤولية. إلى أقصى حد يسمح به القانون، لا يتحمل
   ${BRAND.author} أي أضرار غير مباشرة أو عرضية أو خاصة أو تبعية
   أو خسارة بيانات أو أرباح ناتجة عن استخدام التطبيق.

8. الإنهاء. تنتهي هذه الرخصة تلقائيًا عند مخالفتها، وعليك عندها
   التوقف عن الاستخدام وحذف النسخ.

9. التواصل. للترخيص والأذونات والأعمال:
   ${BRAND.author} <${BRAND.email}>.

جميع الحقوق محفوظة.`;

export const PRIVACY_TEXT_EN = `Privacy Policy — Robo-H
Last updated: December 2026. Contact: ${BRAND.author} <${BRAND.email}>.

1. Local-first. Robo-H is a desktop app. Your projects, files,
   settings, run history, and reports stay on your computer. We do
   not operate servers that collect your content and we do not sell
   personal data — there is nothing to sell because nothing is uploaded.

2. No telemetry by default. Robo-H does not include analytics,
   tracking pixels, or crash reporting that phones home. If a future
   version adds optional diagnostics, it will be opt-in and disclosed here.

3. Network use. The app connects to the network only when you ask it to:
   • opening documentation links in your browser;
   • AI features, which call the provider YOU configure (Ollama, OpenAI,
     Anthropic, DeepSeek, …). Your prompts may leave your machine only
     through that provider, under that provider's own policy;
   • package / browser-library installs you trigger from the terminal.

4. Data you share with us. If you email ${BRAND.email} (bug reports,
   licensing), we use your message only to respond and improve Robo-H.
   We never share it with third parties for marketing.

5. Security. There is no account and no cloud copy to breach. Protect
   your device and backups; test credentials in variable sets are stored
   as plain files in your project — treat them like any other secret.

6. Children. Robo-H is a professional developer tool, not directed at
   children under 13.

7. Changes. Material changes to this policy will ship with the app and
   be noted in the About screen. Questions: ${BRAND.email}.`;

export const PRIVACY_TEXT_AR = `سياسة الخصوصية — Robo-H
آخر تحديث: ديسمبر 2026. التواصل: ${BRAND.author} <${BRAND.email}>.

1. محلي أولًا. Robo-H تطبيق سطح مكتب. مشاريعك وملفاتك وإعداداتك
   وسجل التشغيل والتقارير تبقى على جهازك. لا نشغّل خوادم تجمع محتواك
   ولا نبيع بيانات شخصية — لا يوجد ما يُرفع أصلًا.

2. بلا تتبع افتراضيًا. لا يتضمن التطبيق تحليلات أو بكسلات تتبع
   أو تقارير أعطال تتصل بالخارج. إن أُضيفت تشخيصات مستقبلًا فستكون
   اختيارية ومعلنة هنا.

3. استخدام الشبكة. يتصل التطبيق بالشبكة فقط عندما تطلب ذلك:
   • فتح روابط التوثيق في متصفحك؛
   • مزايا الذكاء الاصطناعي التي تتصل بالمزود الذي تُعدّه أنت
     (Ollama وOpenAI وAnthropic وDeepSeek وغيرها)، وقد تغادر
     طلباتك جهازك عبر ذلك المزود وفق سياسته الخاصة؛
   • تثبيت الحزم أو مكتبة المتصفح التي تشغّلها من الطرفية.

4. البيانات التي ترسلها لنا. إذا راسلت ${BRAND.email} (بلاغات أو ترخيص)
   نستخدم رسالتك للرد وتحسين التطبيق فقط ولا نشاركها مع الغير للتسويق.

5. الأمان. لا يوجد حساب ولا نسخة سحابية. احمِ جهازك ونسخك الاحتياطية؛
   بيانات الاعتماد في مجموعات المتغيرات تُحفظ ملفات عادية في مشروعك
   فعاملها كأي سر آخر.

6. الأطفال. التطبيق أداة مهنية للمطورين وليس موجهًا لمن هم دون 13 عامًا.

7. التغييرات. أي تغيير جوهري سيُشحن مع التطبيق ويُذكر في شاشة «حول».
   للأسئلة: ${BRAND.email}.`;

export const TERMS_TEXT_EN = `Terms of Use — Robo-H
Last updated: December 2026. Contact: ${BRAND.author} <${BRAND.email}>.

1. What Robo-H is. A desktop workspace for authoring and running
   Robot Framework suites with a layer-guarded page-object layout.
   You are responsible for what your tests do.

2. Acceptable use. Use Robo-H only on systems you own or are
   authorized to test. Do not use it to attack, disrupt, scrape in
   violation of terms, or bypass access controls of systems you do
   not own.

3. Your content. You own the tests, keywords, and reports you create.
   You grant no rights in them to us — they never leave your machine
   unless you send them.

4. No warranty; test safely. Automation can delete data, spend money,
   or take systems offline. Review suites, variables, and target
   environments (especially production) before running. Back up data.

5. Liability. To the maximum extent permitted by law, ${BRAND.author}
   is not liable for damages arising from your use of Robo-H,
   including test outcomes.

6. License & trademark. Use of the app is under LICENSE (proprietary,
   all rights reserved); the Robo-H name/logo rules are in TRADEMARK.md.

7. Changes. These terms may be updated with new releases; continued
   use after an update means you accept the updated terms.`;

export const TERMS_TEXT_AR = `شروط الاستخدام — Robo-H
آخر تحديث: ديسمبر 2026. التواصل: ${BRAND.author} <${BRAND.email}>.

1. ما هو التطبيق. بيئة سطح مكتب لكتابة وتشغيل مجموعات
   Robot Framework بهيكلية طبقات منضبطة. أنت مسؤول عما تفعله اختباراتك.

2. الاستخدام المقبول. استخدم التطبيق فقط على أنظمة تملكها أو مخوّل
   باختبارها. لا تستخدمه للهجوم أو التعطيل أو الكشط المخالف للشروط
   أو تجاوز ضوابط الوصول لأنظمة لا تملكها.

3. محتواك. اختباراتك وكلماتك المفتاحية وتقاريرك ملك لك، ولا تمنحنا
   أي حقوق فيها — فهي لا تغادر جهازك إلا إذا أرسلتها أنت.

4. بلا ضمان؛ اختبر بأمان. الأتمتة قد تحذف بيانات أو تنفق مالًا أو
   توقف أنظمة. راجع المجموعات والمتغيرات والبيئات المستهدفة
   (خصوصًا الإنتاج) قبل التشغيل واحتفظ بنسخ احتياطية.

5. المسؤولية. إلى أقصى حد يسمح به القانون، لا يتحمل ${BRAND.author}
   أي أضرار ناتجة عن استخدامك للتطبيق بما فيه نتائج الاختبارات.

6. الترخيص والعلامة. استخدام التطبيق خاضع لملف LICENSE
   (خاص — جميع الحقوق محفوظة)، وقواعد الاسم والشعار في TRADEMARK.md.

7. التغييرات. قد تُحدَّث هذه الشروط مع الإصدارات الجديدة، واستمرارك
   في الاستخدام بعد التحديث يعني قبولك للشروط المحدّثة.`;

export const TRADEMARK_TEXT_EN = `Trademark Notice — Robo-H
Owner: ${BRAND.author} <${BRAND.email}>. All rights reserved.

1. Marks. "Robo-H", the "Robo-H" wordmark, the Robo-H logo/app icon,
   and the distinctive brand styling are trademarks of ${BRAND.author}
   ("the Marks"), whether or not registered.

2. What you MAY do without asking:
   • truthfully say your project "was tested with Robo-H";
   • use unmodified screenshots of Robo-H in docs, tutorials, or reviews;
   • link to Robo-H by name.

3. What needs written permission (${BRAND.email}):
   • using "Robo-H" or the logo in a product, company, domain, or app name;
   • selling or distributing merchandise, templates, or courses branded Robo-H;
   • modifying the logo/icon and presenting it as Robo-H;
   • implying endorsement, partnership, or official status.

4. No confusion. Do not name forks, plugins, or services in a way that
   suggests they are Robo-H or come from ${BRAND.author}. A clear name
   like "Acme Toolkit (works with Robo-H)" is fine; "Robo-H Pro" is not.

5. Enforcement. Misuse may require you to rename, rebrand, or remove
   the Marks. The owner reserves all rights, including legal remedies.

Robot Framework® is a separate trademark of its respective owners;
Browser library, Tauri, and React marks belong to their projects.
Robo-H is an independent tool and is not affiliated with or endorsed
by those projects.`;

export const TRADEMARK_TEXT_AR = `إشعار العلامة التجارية — Robo-H
المالك: ${BRAND.author} <${BRAND.email}>. جميع الحقوق محفوظة.

1. العلامات. اسم "Robo-H" والشعار وأيقونة التطبيق والهوية البصرية
   علامات تجارية مملوكة لـ ${BRAND.author} سواء سُجّلت أم لا.

2. ما يجوز دون إذن:
   • قول إن مشروعك "اختُبر باستخدام Robo-H" بصدق؛
   • استخدام لقطات شاشة غير معدّلة في التوثيق والشروح والمراجعات؛
   • الإشارة إلى Robo-H بالاسم مع رابط.

3. ما يحتاج إذنًا كتابيًا (${BRAND.email}):
   • استخدام الاسم أو الشعار في منتج أو شركة أو نطاق أو تطبيق؛
   • بيع أو توزيع منتجات أو قوالب أو دورات بعلامة Robo-H؛
   • تعديل الشعار وتقديمه كأنه Robo-H؛
   • الإيحاء بشراكة أو اعتماد أو صفة رسمية.

4. منع الالتباس. لا تسمِّ الفروع أو الإضافات أو الخدمات بما يوحي
   أنها Robo-H أو صادرة عن ${BRAND.author}. اسم واضح مثل
   «عدة Acme (تعمل مع Robo-H)» مقبول، أما «Robo-H Pro» فغير مقبول.

5. الإنفاذ. قد يتطلب إساءة الاستخدام إعادة التسمية أو إزالة العلامات،
   ويحتفظ المالك بجميع الحقوق بما فيها الطرق القانونية.

Robot Framework® علامة لأصحابها، وكذلك علامات Browser وTauri وReact
لمشاريعها. Robo-H أداة مستقلة غير تابعة لتلك المشاريع ولا معتمدة منها.`;

export const THIRDPARTY_TEXT_EN = `Third-party credits — Robo-H ${BRAND.version}

Robo-H stands on open-source shoulders. Licenses below apply to those
components only; Robo-H itself remains proprietary (see LICENSE).

• Tauri v2 (MIT / Apache-2.0) — desktop shell
• React + React DOM (MIT) — UI
• Monaco Editor / @monaco-editor/react (MIT) — code editor
• Vite (MIT) — build tooling
• lucide-react (ISC) — icons
• lucide-animated (MIT) — animated icons, vendored subset
• motion (MIT) — animation engine for lucide-animated icons
• line-md (MIT © 2020 Vjacheslav Trushkin) — animated icons, vendored subset
• Robot Framework (Apache-2.0) — test execution (external tool)
• robotframework-browser / Playwright (Apache-2.0) — browser automation
• Rust crates per Cargo.lock (MIT / Apache-2.0 / ISC — see crate sources)

Full license texts ship with each dependency (node_modules / crates.io).
Robot Framework® and other marks belong to their owners; no endorsement
is implied. Questions: ${BRAND.email}.`;

export const THIRDPARTY_TEXT_AR = `شكر وتقدير لمكونات الغير — Robo-H ${BRAND.version}

يقوم Robo-H على أكتاف برمجيات مفتوحة المصدر. رخصها أدناه تخص تلك
المكونات فقط؛ أما Robo-H نفسه فيبقى خاصًا (راجع LICENSE).

• Tauri v2 (MIT / Apache-2.0) — غلاف سطح المكتب
• React + React DOM (MIT) — الواجهة
• Monaco Editor / @monaco-editor/react (MIT) — محرر الأكواد
• Vite (MIT) — أدوات البناء
• lucide-react (ISC) — الأيقونات
• lucide-animated (MIT) — أيقونات متحركة (جزء مضمّن)
• motion (MIT) — محرك الحركة لأيقونات lucide-animated
• line-md (MIT © 2020 Vjacheslav Trushkin) — أيقونات متحركة (جزء مضمّن)
• Robot Framework (Apache-2.0) — تنفيذ الاختبارات (أداة خارجية)
• robotframework-browser / Playwright (Apache-2.0) — أتمتة المتصفح
• صناديق Rust حسب Cargo.lock (MIT / Apache-2.0 / ISC — راجع مصادرها)

النصوص الكاملة للرخص مرفقة مع كل اعتماد (node_modules / crates.io).
العلامات مثل Robot Framework® لأصحابها ولا يعني ذكرها أي اعتماد.
للأسئلة: ${BRAND.email}.`;
