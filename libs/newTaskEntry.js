import GObject from 'gi://GObject';
import St from 'gi://St';

import { PopupBaseMenuItem } from 'resource:///org/gnome/shell/ui/popupMenu.js';
import { gettext as _ } from 'resource:///org/gnome/shell/extensions/extension.js';

export const NewTaskEntry = GObject.registerClass({
    GTypeName: 'NewTaskEntry',
}, class extends PopupBaseMenuItem {
    _init(manager) {
        super._init({
            activate: false,
            hover: false,
            can_focus: false,
        });
        this.remove_style_class_name('popup-inactive-menu-item');
        this.add_style_class_name('todo-new-task');

        this._manager = manager;
        this._entry = new St.Entry({
            name: 'newTaskEntry',
            hint_text: _('New task…'),
            can_focus: true,
            x_expand: true,
        });
        this._entry.add_style_class_name('todo-new-task-entry');
        this.add_child(this._entry);

        this._entry.clutter_text.connect('activate', () => this._submit());
    }

    _submit() {
        const text = this._entry.get_text().trim();
        if (text === '')
            return;

        this._entry.set_text('');
        this._manager.addTask(text);
    }

    grab_key_focus() {
        this._entry.grab_key_focus();
    }
});
