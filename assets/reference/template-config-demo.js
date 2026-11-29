/* The public configuration function from packages/template-imports/ngx-template-imports.ts.
   Keep its JavaScript body in sync when changing the helper. */
(() => {
  function ngxTemplateImports(config) {
    if (!config.constants && !config.standalone) {
      throw new Error('Template imports require a constants or standalone configuration.');
    }
    return config;
  }

  const form = document.querySelector('.config-demo');
  form.hidden = false;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(form);
    const config = {};
    if (fields.has('constants')) {
      config.constants = {
        features: [{ templates: 'orders/**/*.html', constants: 'orders/*.constants.ts' }],
      };
    }
    if (fields.has('standalone')) {
      config.standalone = {
        features: [
          {
            templates: 'orders/**/*.html',
            imports: [{ from: '@angular/common', name: 'DecimalPipe' }],
          },
        ],
      };
    }
    const result = form.querySelector('output');
    try {
      result.textContent = JSON.stringify(ngxTemplateImports(config), null, 2);
    } catch (error) {
      result.textContent =
        document.documentElement.lang === 'ja'
          ? '定数か standalone のインポートを1つ以上選んでください。\n' + error.message
          : error.message;
    }
  });
})();
