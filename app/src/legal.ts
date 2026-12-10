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

export const LICENSE_TEXT_EN = `EasyRF End-User License (Proprietary — All Rights Reserved)
Version 1.0 — Effective 2026
Copyright (c) ${BRAND.copyrightYear} ${BRAND.author} <${BRAND.email}>. All rights reserved.

1. Ownership. EasyRF, including its source code, binaries, icons,
   documentation, templates, and the "EasyRF" name and logo, is the
   exclusive property of ${BRAND.author}. No ownership is transferred
   by this license.

2. License grant. The copyright holder grants you a non-exclusive,
   non-transferable, revocable license to install and use EasyRF for
   your own testing and automation work on any number of your devices.

3. Restrictions. You may not, without prior written permission from
   ${BRAND.author} (${BRAND.email}):
   (a) sell, sublicense, rent, lease, or redistribute EasyRF or any
       substantial part of it;
   (b) remove or alter copyright, trademark, or "All rights reserved"
       notices;
   (c) misrepresent authorship or pass EasyRF off as your own product;
   (d) use the EasyRF name, logo, or branding on a competing or
       derivative product (see TRADEMARK.md).

4. Templates and output. Project templates scaffolded by EasyRF and
   test artifacts you create with it are yours. This license covers
   the EasyRF application itself, not the tests you write.

5. Third-party components. EasyRF builds on open-source software
   (Tauri, React, Robot Framework, and others). Their licenses apply
   to those components only and are listed under About → Credits.

6. No warranty. EasyRF is provided "AS IS", without warranty of any
   kind, express or implied, including merchantability, fitness for a
   particular purpose, and non-infringement. You run tests at your own
   risk; always review commands before executing them against real systems.

7. Limitation of liability. To the maximum extent permitted by law,
   ${BRAND.author} is not liable for any indirect, incidental,
   special, consequential, or punitive damages, or any loss of data,
   profits, or business, arising from the use of EasyRF.

8. Termination. This license terminates automatically if you breach
   it. Upon termination you must stop using and delete copies of EasyRF.

9. Contact. For licensing, permission, or business inquiries:
   ${BRAND.author} <${BRAND.email}>.

All rights reserved.`;

export const LICENSE_TEXT_AR = `رخصة استخدام EasyRF (خاصة — جميع الحقوق محفوظة)
الإصدار 1.0 — سارية من 2026
حقوق النشر © ${BRAND.copyrightYear} ${BRAND.author} <${BRAND.email}>. جميع الحقوق محفوظة.

1. الملكية. تطبيق EasyRF — بما فيه الكود والمخرجات والأيقونات
   والتوثيق والقوالب واسم "EasyRF" وشعاره — ملك حصري لـ ${BRAND.author}،
   ولا تنتقل إليك أي ملكية بهذه الرخصة.

2. منح الاستخدام. يمنحك صاحب الحق رخصة غير حصرية وغير قابلة للتحويل
   وقابلة للإلغاء لتثبيت EasyRF واستخدامه في أعمال الاختبار والأتمتة
   الخاصة بك على أي عدد من أجهزتك.

3. القيود. لا يجوز دون إذن كتابي مسبق من ${BRAND.author} (${BRAND.email}):
   (أ) بيع التطبيق أو تأجيره أو إعادة توزيعه أو ترخيصه للغير؛
   (ب) إزالة أو تغيير إشعارات حقوق النشر أو العلامات التجارية؛
   (ج) ادعاء ملكية التطبيق أو نسبه لنفسك؛
   (د) استخدام اسم أو شعار EasyRF على منتج منافس أو مشتق (راجع TRADEMARK.md).

4. القوالب والمخرجات. القوالب التي ينشئها التطبيق وملفات الاختبار
   التي تكتبها ملك لك. هذه الرخصة تغطي تطبيق EasyRF نفسه وليس اختباراتك.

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

export const PRIVACY_TEXT_EN = `Privacy Policy — EasyRF
Last updated: December 2026. Contact: ${BRAND.author} <${BRAND.email}>.

1. Local-first. EasyRF is a desktop app. Your projects, files,
   settings, run history, and reports stay on your computer. We do
   not operate servers that collect your content and we do not sell
   personal data — there is nothing to sell because nothing is uploaded.

2. No telemetry by default. EasyRF does not include analytics,
   tracking pixels, or crash reporting that phones home. If a future
   version adds optional diagnostics, it will be opt-in and disclosed here.

3. Network use. The app connects to the network only when you ask it to:
   • opening documentation links in your browser;
   • AI features, which call the provider YOU configure (Ollama, OpenAI,
     Anthropic, DeepSeek, …). Your prompts may leave your machine only
     through that provider, under that provider's own policy;
   • package / browser-library installs you trigger from the terminal.

4. Data you share with us. If you email ${BRAND.email} (bug reports,
   licensing), we use your message only to respond and improve EasyRF.
   We never share it with third parties for marketing.

5. Security. There is no account and no cloud copy to breach. Protect
   your device and backups; test credentials in variable sets are stored
   as plain files in your project — treat them like any other secret.

6. Children. EasyRF is a professional developer tool, not directed at
   children under 13.

7. Changes. Material changes to this policy will ship with the app and
   be noted in the About screen. Questions: ${BRAND.email}.`;

export const PRIVACY_TEXT_AR = `سياسة الخصوصية — EasyRF
آخر تحديث: ديسمبر 2026. التواصل: ${BRAND.author} <${BRAND.email}>.

1. محلي أولًا. EasyRF تطبيق سطح مكتب. مشاريعك وملفاتك وإعداداتك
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

export const TERMS_TEXT_EN = `Terms of Use — EasyRF
Last updated: December 2026. Contact: ${BRAND.author} <${BRAND.email}>.

1. What EasyRF is. A desktop workspace for authoring and running
   Robot Framework suites with a layer-guarded page-object layout.
   You are responsible for what your tests do.

2. Acceptable use. Use EasyRF only on systems you own or are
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
   is not liable for damages arising from your use of EasyRF,
   including test outcomes.

6. License & trademark. Use of the app is under LICENSE (proprietary,
   all rights reserved); the EasyRF name/logo rules are in TRADEMARK.md.

7. Changes. These terms may be updated with new releases; continued
   use after an update means you accept the updated terms.`;

export const TERMS_TEXT_AR = `شروط الاستخدام — EasyRF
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

export const TRADEMARK_TEXT_EN = `Trademark Notice — EasyRF
Owner: ${BRAND.author} <${BRAND.email}>. All rights reserved.

1. Marks. "EasyRF", the "Easy RF" wordmark, the EasyRF logo/app icon,
   and the distinctive brand styling are trademarks of ${BRAND.author}
   ("the Marks"), whether or not registered.

2. What you MAY do without asking:
   • truthfully say your project "was tested with EasyRF";
   • use unmodified screenshots of EasyRF in docs, tutorials, or reviews;
   • link to EasyRF by name.

3. What needs written permission (${BRAND.email}):
   • using "EasyRF" or the logo in a product, company, domain, or app name;
   • selling or distributing merchandise, templates, or courses branded EasyRF;
   • modifying the logo/icon and presenting it as EasyRF;
   • implying endorsement, partnership, or official status.

4. No confusion. Do not name forks, plugins, or services in a way that
   suggests they are EasyRF or come from ${BRAND.author}. A clear name
   like "Acme Toolkit (works with EasyRF)" is fine; "EasyRF Pro" is not.

5. Enforcement. Misuse may require you to rename, rebrand, or remove
   the Marks. The owner reserves all rights, including legal remedies.

Robot Framework® is a separate trademark of its respective owners;
Browser library, Tauri, and React marks belong to their projects.
EasyRF is an independent tool and is not affiliated with or endorsed
by those projects.`;

export const TRADEMARK_TEXT_AR = `إشعار العلامة التجارية — EasyRF
المالك: ${BRAND.author} <${BRAND.email}>. جميع الحقوق محفوظة.

1. العلامات. اسم "EasyRF" والشعار وأيقونة التطبيق والهوية البصرية
   علامات تجارية مملوكة لـ ${BRAND.author} سواء سُجّلت أم لا.

2. ما يجوز دون إذن:
   • قول إن مشروعك "اختُبر باستخدام EasyRF" بصدق؛
   • استخدام لقطات شاشة غير معدّلة في التوثيق والشروح والمراجعات؛
   • الإشارة إلى EasyRF بالاسم مع رابط.

3. ما يحتاج إذنًا كتابيًا (${BRAND.email}):
   • استخدام الاسم أو الشعار في منتج أو شركة أو نطاق أو تطبيق؛
   • بيع أو توزيع منتجات أو قوالب أو دورات بعلامة EasyRF؛
   • تعديل الشعار وتقديمه كأنه EasyRF؛
   • الإيحاء بشراكة أو اعتماد أو صفة رسمية.

4. منع الالتباس. لا تسمِّ الفروع أو الإضافات أو الخدمات بما يوحي
   أنها EasyRF أو صادرة عن ${BRAND.author}. اسم واضح مثل
   «عدة Acme (تعمل مع EasyRF)» مقبول، أما «EasyRF Pro» فغير مقبول.

5. الإنفاذ. قد يتطلب إساءة الاستخدام إعادة التسمية أو إزالة العلامات،
   ويحتفظ المالك بجميع الحقوق بما فيها الطرق القانونية.

Robot Framework® علامة لأصحابها، وكذلك علامات Browser وTauri وReact
لمشاريعها. EasyRF أداة مستقلة غير تابعة لتلك المشاريع ولا معتمدة منها.`;

export const THIRDPARTY_TEXT_EN = `Third-party credits — EasyRF ${BRAND.version}

EasyRF stands on open-source shoulders. Licenses below apply to those
components only; EasyRF itself remains proprietary (see LICENSE).

• Tauri v2 (MIT / Apache-2.0) — desktop shell
• React + React DOM (MIT) — UI
• Monaco Editor / @monaco-editor/react (MIT) — code editor
• Vite (MIT) — build tooling
• lucide-react (ISC) — icons
• Robot Framework (Apache-2.0) — test execution (external tool)
• robotframework-browser / Playwright (Apache-2.0) — browser automation
• Rust crates per Cargo.lock (MIT / Apache-2.0 / ISC — see crate sources)

Full license texts ship with each dependency (node_modules / crates.io).
Robot Framework® and other marks belong to their owners; no endorsement
is implied. Questions: ${BRAND.email}.`;

export const THIRDPARTY_TEXT_AR = `شكر وتقدير لمكونات الغير — EasyRF ${BRAND.version}

يقوم EasyRF على أكتاف برمجيات مفتوحة المصدر. رخصها أدناه تخص تلك
المكونات فقط؛ أما EasyRF نفسه فيبقى خاصًا (راجع LICENSE).

• Tauri v2 (MIT / Apache-2.0) — غلاف سطح المكتب
• React + React DOM (MIT) — الواجهة
• Monaco Editor / @monaco-editor/react (MIT) — محرر الأكواد
• Vite (MIT) — أدوات البناء
• lucide-react (ISC) — الأيقونات
• Robot Framework (Apache-2.0) — تنفيذ الاختبارات (أداة خارجية)
• robotframework-browser / Playwright (Apache-2.0) — أتمتة المتصفح
• صناديق Rust حسب Cargo.lock (MIT / Apache-2.0 / ISC — راجع مصادرها)

النصوص الكاملة للرخص مرفقة مع كل اعتماد (node_modules / crates.io).
العلامات مثل Robot Framework® لأصحابها ولا يعني ذكرها أي اعتماد.
للأسئلة: ${BRAND.email}.`;
