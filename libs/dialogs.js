import Pango from 'gi://Pango';
import St from 'gi://St';

import { ModalDialog } from 'resource:///org/gnome/shell/ui/modalDialog.js';
import { gettext as _ } from 'resource:///org/gnome/shell/extensions/extension.js';

function createLabel(text, styleClass) {
    const label = new St.Label({
        text,
        style_class: styleClass,
        x_expand: true,
    });
    label.clutter_text.set_line_wrap(true);
    label.clutter_text.set_line_wrap_mode(Pango.WrapMode.WORD_CHAR);
    return label;
}

function createDialog(title, message) {
    const dialog = new ModalDialog({
        styleClass: 'todo-dialog',
    });
    dialog.contentLayout.add_child(createLabel(title, 'todo-dialog-title'));
    dialog.contentLayout.add_child(createLabel(message, 'todo-dialog-message'));
    return dialog;
}

export function showMessage(title, message) {
    const dialog = createDialog(title, message);
    dialog.addButton({
        label: _('Close'),
        action: () => dialog.close(),
    });
    dialog.open();
    return dialog;
}

export function confirmAction(title, message, confirmLabel, onConfirm) {
    const dialog = createDialog(title, message);
    dialog.addButton({
        label: _('Cancel'),
        action: () => dialog.close(),
    });
    dialog.addButton({
        label: confirmLabel,
        default: true,
        action: () => {
            dialog.close();
            onConfirm();
        },
    });
    dialog.open();
    return dialog;
}
