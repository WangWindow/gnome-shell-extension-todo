import Prefs from './preferences/libs/prefs.js';

const schema = 'org.gnome.shell.extensions.TodoTxt';

import {ExtensionPreferences, gettext as _} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class TodoTxtExtensionPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const prefs = new Prefs(schema, window);
        window.search_enabled = true;
        prefs.fillPreferencesWindow(window);
    }
}
/* vi: set expandtab tabstop=4 shiftwidth=4: */
