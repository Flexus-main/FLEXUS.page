import { on } from '../../core/bus.js';
import { EV } from '../../core/events.js';
import { plural } from '../../core/format.js';
import { toast } from '../../core/toast.js';
import { view } from '../state.js';

export function initMissingNotice() {
  on(EV.MODEL_SHOWN, ({ meta, missing }) => {
    if (!missing) return;
    setTimeout(() => {
      if (view.meta !== meta || !missing.size) return;
      const names = [...missing];
      const title = names.length === 1 ? `Текстуру не знайдено: ${names[0]}` : `Не знайдено ${names.length} ${plural(names.length, 'текстуру', 'текстури', 'текстур')}`;
      const hint = meta.source === 'drive'
        ? 'Покладіть текстури (PNG, JPG, TGA або PSD) на Google Диск у будь-яку папку, яку бачить команда, або вбудуйте їх у FBX (Embed Media).'
        : 'Перетягніть текстури у вікно разом із FBX або вбудуйте їх у FBX (Embed Media).';
      toast(title, 'warn', 12000, `${names.length > 1 ? `${names.join('\n')}\n\n` : ''}Замість них показано стандартний матеріал. ${hint}`);
    }, 2500);
  });
}
