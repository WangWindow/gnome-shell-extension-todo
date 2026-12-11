import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import { TodoTxtManager } from './libs/todoTxtManager.js';

export default class TodoTxtExtension extends Extension {
    enable() {
        this._manager = new TodoTxtManager(this);
        Main.panel.addToStatusArea('todoTxt', this._manager);
    }

    disable() {
        this._manager?.destroy();
        this._manager = null;
    }
}
