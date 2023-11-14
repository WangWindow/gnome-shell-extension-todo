const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Types = Extension.imports.preferences.types;
const Utils = Extension.imports.libs.utils;

export class SettingsType {
    get_widget() {
        return 'unknown';
    }

    get_row() {
        return this.get_widget();
    }

    get_signal() {
        return null;
    }

    get_value_from_widget(_object) {
        return null;
    }

    update_widget(_widget, _setting_value) {
    }

    validate(_setting, _setting_data) {
        return [true, ''];
    }

    extra(_params) {
    }

    additional_templates() {
        return [];
    }
}

export function getType(data) {
    if (Utils.isChildValid(data, 'widget')) {
        if (data['widget'] === 'spin') {
            return new Types.spinType.SpinType();
        }
        if (data['widget'] === 'color') {
            return new Types.colorType.ColorType();
        }
        if (data['widget'] === 'priorityMarkup') {
            return new Types.priorityMarkupType.PriorityMarkupType();
        }
    }
    if (data['type'] === 'boolean') {
        return new Types.booleanType.BooleanType();
    }
    if (data['type'] === 'integer') {
        return new Types.integerType.IntegerType();
    }
    if (data['type'] === 'string') {
        return new Types.stringType.StringType();
    }
    if (data['type'] === 'path') {
        return new Types.pathType.PathType();
    }
    if (data['type'] === 'help') {
        return new Types.helpType.HelpType();
    }
    if (data['type'] === 'shortcut') {
        return new Types.shortcutType.ShortcutType();
    }
    return null;
}
