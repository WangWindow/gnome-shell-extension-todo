const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Preferences = Extension.imports.preferences;
const Utils = Extension.imports.utils;

/* exported SettingsType */
var SettingsType = class {
    get_widget() {
        return 'unknown';
    }

    get_row() {
        return this.get_widget();
    }

    get_signal() {
        return null;
    }

    get_value_from_widget(ignored_object) {
        return null;
    }

    update_widget(ignored_widget, ignored_setting_value) {
    }

    validate(ignored_setting, ignored_setting_data) {
        return [true, ''];
    }

    extra(ignored_params) {
    }

    additional_templates() {
        return [];
    }
};

/* exported getType */
function getType(data) {
    if (Utils.isChildValid(data, 'widget')) {
        if (data['widget'] == 'spin') {
            return new Preferences.spinType.SpinType();
        }
        if (data['widget'] == 'color') {
            return new Preferences.colorType.ColorType();
        }
        if (data['widget'] == 'priorityMarkup') {
            return new Preferences.priorityMarkupType.PriorityMarkupType();
        }
    }
    if (data['type'] == 'boolean') {
        return new Preferences.booleanType.BooleanType();
    }
    if (data['type'] == 'integer') {
        return new Preferences.integerType.IntegerType();
    }
    if (data['type'] == 'string') {
        return new Preferences.stringType.StringType();
    }
    if (data['type'] == 'path') {
        return new Preferences.pathType.PathType();
    }
    if (data['type'] == 'help') {
        return new Preferences.helpType.HelpType();
    }
    if (data['type'] == 'shortcut') {
        return new Preferences.shortcutType.ShortcutType();
    }
    return null;
}

