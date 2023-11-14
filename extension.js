// This extension was developed by Bart Libert
//
// Based on code by :
// * Baptiste Saleil http://bsaleil.org/
// * Arnaud Bonatti https://github.com/Obsidien
//
// Licence: GPLv2+

import { TodoTxtManager } from './libs/todoTxtManager.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

/* exported init */
function init(ignored_metadata) {
    ExtensionUtils.initTranslations();
    return new TodoTxtManager.TodoTxtManager();
}

/* vi: set expandtab tabstop=4 shiftwidth=4: */
