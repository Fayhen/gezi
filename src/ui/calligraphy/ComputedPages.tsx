import { useEditor, useI18n } from '@/ui/context';

// Com caracteres, as páginas saem do texto: o campo só mostra o total.
export function ComputedPages() {
  const { m, t, num, plural } = useI18n();
  const { state } = useEditor();
  const { trace } = state.config.value;
  const { summary } = state.scene.value;
  const characters = [...(summary.characters ?? '')].length;
  const rowsPerChar = Math.max(1, Math.min(trace?.rowsPerChar ?? 1, summary.rows));
  const perPage = Math.floor(summary.rows / rowsPerChar) * rowsPerChar;
  return (
    <div class="gz-field">
      <div class="gz-computed-row">
        <label for="gz-pages" class="gz-label">
          {m.page.pages} <span class="gz-label-note">· {m.calligraphy.pagesComputed}</span>
        </label>
        <input
          id="gz-pages"
          class="gz-computed"
          type="text"
          readOnly
          value={num(summary.pages)}
          aria-describedby="gz-pages-computed"
        />
      </div>
      <p id="gz-pages-computed" class="gz-help">
        {t(m.calligraphy.pagesComputedHelp, {
          characters: plural(m.calligraphy.characters, characters),
          rows: plural(m.calligraphy.rows, rowsPerChar),
          lines: plural(m.summary.lines, characters * rowsPerChar),
          perPage: num(perPage),
        })}
      </p>
    </div>
  );
}
