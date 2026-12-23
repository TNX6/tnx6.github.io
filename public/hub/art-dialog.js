export const dialogMarkup = `<dialog id="art-viewer" aria-labelledby="art-title">
    <header class="art-header">
      <div class="art-author">
        <h2 id="art-title"></h2>
        <a id="art-handle" target="_blank" rel="noopener noreferrer" dir="ltr">
          <bdi></bdi><span data-icon="brand-twitch"></span>
        </a>
      </div>
      <button id="art-copy" aria-label="نسخ رابط الرسمة" title="نسخ رابط الرسمة">
        <span data-icon="link"></span><span class="copy-label">نسخ الرابط</span>
      </button>
      <button class="icon-button" id="art-close" aria-label="إغلاق" data-icon="x" autofocus></button>
    </header>
    <div id="art-fallback" hidden>
      <label for="art-url">انسخ رابط المعاينة</label>
      <input id="art-url" type="text" dir="ltr" readonly>
    </div>
    <div class="art-stage" id="art-stage" aria-label="عرض الرسمة" role="group">
      <img id="art-image" alt="" draggable="false">
      <span id="art-error" hidden>تعذّر تحميل الرسمة</span>
    </div>
    <div class="art-controls">
      <div class="art-step">
        <button id="art-prev" class="icon-button" aria-label="الرسمة السابقة" data-icon="chevron-right"></button>
        <span id="art-index" aria-live="polite"></span>
        <button id="art-next" class="icon-button" aria-label="الرسمة التالية" data-icon="chevron-left"></button>
      </div>
      <small class="art-hint">كبّر الرسمة واسحبها عشان تشوف التفاصيل</small>
      <div class="art-zoom" dir="ltr">
        <button id="art-minus" class="icon-button" aria-label="تصغير" title="تصغير" data-icon="zoom-out"></button>
        <button id="art-reset" aria-label="إعادة الحجم الأصلي" title="إعادة الحجم الأصلي">100%</button>
        <button id="art-plus" class="icon-button" aria-label="تكبير" title="تكبير" data-icon="zoom-in"></button>
      </div>
    </div>
    <nav id="art-strip" aria-label="مصغرات الرسمات"></nav>
  </dialog>`;
