const { Gtk, Gdk, Gio } = imports.gi;

const ExtensionUtils = imports.misc.extensionUtils;
const Extension = ExtensionUtils.getCurrentExtension();
const Settings = Extension.imports.settings.Settings;
const Shared = Extension.imports.sharedConstants;
const Utils = Extension.imports.utils;

const Gettext = imports.gettext.domain('todotxt');
const _ = Gettext.gettext;


const schema = 'org.gnome.shell.extensions.TodoTxt';

const SettingsType = class {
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

const BooleanSetting = class extends SettingsType {
    get_widget() {
        return 'switch';
    }

    get_row() {
        return 'row';
    }

    get_signal() {
        return 'state-set';
    }

    get_value_from_widget(object) {
        return object.active;
    }

    update_widget(widget, setting_value) {
        widget.set_active(setting_value);
    }
};

const IntegerSetting = class extends SettingsType {
    get_widget() {
        return 'combo';
    }

    get_signal() {
        return 'notify::selected';
    }

    get_value_from_widget(object) {
        return object.get_selected();
    }

    update_widget(widget, setting_value) {
        widget.set_selected(setting_value);
    }
};

const StringSetting = class extends SettingsType {
    get_widget() {
        return 'entry';
    }

    get_signal() {
        return 'activate';
    }

    get_value_from_widget(object) {
        return object.get_text();
    }

    update_widget(widget, setting_value) {
        widget.set_text(setting_value);
    }

    extra(params) {
        const focusController = new Gtk.EventControllerFocus();
        focusController.connect('leave', (ignored_object) => {
            params.settings.set(params.setting, this.get_value_from_widget(params.widget));
            this.update_widget(params.widget, this.get_value_from_widget(params.widget));
        });
        params.widget.add_controller(focusController);
    }
};

const ColorSetting = class extends SettingsType {
    get_widget() {
        return 'color-button';
    }

    get_signal() {
        return 'color-set';
    }

    get_value_from_widget(object) {
        return object.get_rgba().to_string();
    }

    update_widget(widget, setting_value) {
        const currentColor = new Gdk.RGBA();
        currentColor.parse(setting_value);
        widget.set_rgba(currentColor);
    }
};

const SpinSetting = class extends SettingsType {
    get_widget() {
        return 'spin-button';
    }

    get_signal() {
        return 'value-changed';
    }

    get_value_from_widget(object) {
        return object.get_value_as_int();
    }

    update_widget(widget, setting_value) {
        widget.set_value(setting_value);
    }
};

const PathSetting = class extends SettingsType {
    _selectPath(entryTarget, title, setting, settings, prefsWindow) {
        let dialogTitle = _("Select file");
        if (title !== null) {
            dialogTitle = title;
        }
        const chooser = new Gtk.FileChooserDialog({
            title: dialogTitle,
            action: Gtk.FileChooserAction.OPEN,
            modal: true,
            transient_for: prefsWindow
        });

        chooser.add_button(_("Cancel"), Gtk.ResponseType.CANCEL);
        chooser.add_button(_("Open"), Gtk.ResponseType.OK);
        chooser.set_default_response(Gtk.ResponseType.OK);
        chooser.connect('response', (dialog, response_id) => {
            if (response_id === Gtk.ResponseType.OK) {
                const file = dialog.get_file();
                if (file) {
                    entryTarget.set_subtitle(file.get_path());
                    settings.set(setting, file.get_path());
                }
            }
            dialog.destroy();
        });
        chooser.show();
    }

    get_widget() {
        return 'path';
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

    update_widget(widget, setting_value) {
        widget.set_subtitle(setting_value);
    }

    extra(params) {
        params.widget.connect('activated', (ignored_object) => {
            this._selectPath(params.widget, _(params.settings.getExtraParams(params.setting)['description']),
                params.setting, params.settings, params.prefsWindow);
        });
    }
};

const HelpSetting = class extends SettingsType {
    get_widget() {
        return 'help-button';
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

    validate(setting, setting_data) {
        if (setting_data['url'] === null || setting_data['url'] === undefined) {
            return [false, `${setting} has no url`];
        }
        return [true, ''];
    }

    extra(params) {
        params.widget.connect('clicked', (ignored_object) => {
            Gio.AppInfo.launch_default_for_uri_async(params.setting_data['url'], null, null, null);
        });
    }
};

const ShortcutSetting = class extends SettingsType {
    get_widget() {
        return 'shortcut';
    }

    get_row() {
        return this.get_widget();
    }

    extra(params) {
        const accelerator_label = params.builder.get_object(`${params.setting}-shortcut-accelerator-label`);
        if (accelerator_label === null) {
            params.logger.error(`No accelerator_label for ${params.setting}`);
            return;
        }
        accelerator_label.set_text(params.settings.get(params.setting));
        params.widget.connect('activated', (ignored_object) => {
            this._selectShortcut(params.setting, params.settings, accelerator_label, params.builder, params.logger);
        });
    }

    additional_templates() {
        return [`${Extension.path}/preferences/shortcutEditor.xml`];
    }

    _selectShortcut(shortcut, settings, label, builder, logger) {
        const dialog = builder.get_object('shortcut-editor-dialog');
        if (dialog === null) {
            logger.error(`No dialog for ${shortcut}`);
            return;
        }
        const controller = builder.get_object('shortcut-editor-event-controller');
        if (controller === null) {
            logger.error(`No controller for ${shortcut}`);
            return;
        }
        const accelerator_label = builder.get_object(`${shortcut}-shortcut-accelerator-label`);
        if (accelerator_label === null) {
            logger.error(`No accelerator_label for ${shortcut}`);
            return;
        }
        accelerator_label.set_text(settings.get(shortcut));
        controller.connect('key-pressed', (widget, keyval, keycode, state) => {
            let mask = state & Gtk.accelerator_get_default_mod_mask();
            mask &= ~Gdk.ModifierType.LOCK_MASK;

            if (mask === 0 && keyval === Gdk.KEY_Escape) { // eslint-disable-line no-magic-numbers
                logger.info(`${shortcut} not changed`);
                dialog.close();
                return Gdk.EVENT_STOP;
            }

            if (mask === 0 && keyval === Gdk.KEY_BackSpace) { // eslint-disable-line no-magic-numbers
                settings.set(shortcut, '');
                label.set_text('');
                dialog.close();
                return Gdk.EVENT_STOP;
            }

            if (
                !Utils.isBindingValid({ mask, keycode, keyval }) ||
                !Utils.isAccelValid({ mask, keyval })
            ) {
                return Gdk.EVENT_STOP;
            }


            const keybinding = Gtk.accelerator_name_with_keycode(
                null,
                keyval,
                keycode,
                mask
            );
            settings.set(shortcut, keybinding);
            label.set_text(keybinding);
            dialog.close();
            return Gdk.EVENT_STOP;
        });
        dialog.present();
    }
};

var Prefs = class {

    constructor(schema, prefsWindow) {
        this.logger = Utils.getDefaultLogger();
        this.logger.level = Shared.LOG_INFO;
        const params = {
            settingsFile: `${Extension.path}/settings.json`,
            schema,
            logger: this.logger
        };

        this.settings = new Settings(params);
        this.builder = Gtk.Builder.new();
        this.builder.add_from_file(`${Extension.path}/prefs.xml`);
        this.window = prefsWindow;
    }

    _optionToInteger(option) {
        const result = /^#(.*)#$/.exec(option);
        if (result !== null) {
            // eslint-disable-next-line no-magic-numbers
            const importPath = result[1].charAt(0).toLowerCase() + result[1].substring(1);
            const parts = importPath.split('.');
            const FIRST_PART = 0;
            let temp = Extension.imports[parts[FIRST_PART]];
            for (let i = 1; i < parts.length; i++) {
                temp = temp[parts[i]];
            }
            return parseInt(temp);
        }
        return parseInt(option);
    }

    _convertOptionArrayToIndexedArray(optionArray) {
        const indexedOptions = {};
        for (const option in optionArray) {
            if (Object.prototype.hasOwnProperty.call(optionArray, option)) {
                indexedOptions[this._optionToInteger(option)] = optionArray[option];
            }
        }
        return indexedOptions;
    }

    _getSensitivityArrayFromData(data) {
        if (!Utils.isChildValid(data, 'extra_params')) {
            return null;
        }
        if (!Utils.isChildValid(data['extra_params'], 'sensitivity')) {
            return null;
        }
        return data['extra_params']['sensitivity'];
    }

    _isSensitive(data) {
        const sensitivityArray = this._getSensitivityArrayFromData(data);
        if (sensitivityArray === null) {
            return true;
        }
        for (const checkSetting in sensitivityArray) {
            if (Object.prototype.hasOwnProperty.call(sensitivityArray, checkSetting)) {
                let checkSettingArray = sensitivityArray[checkSetting];
                if (this.settings.getType(checkSetting) == 'integer') {
                    checkSettingArray = this._convertOptionArrayToIndexedArray(sensitivityArray[
                        checkSetting]);
                }
                const currentCheckSettingValue = this.settings.get(checkSetting);
                if (typeof checkSettingArray[currentCheckSettingValue] != 'undefined') {
                    return checkSettingArray[currentCheckSettingValue];
                }
            }
        }
        return true;
    }

    _registerSensitivity(data, callback) {
        const sensitivityArray = this._getSensitivityArrayFromData(data);
        if (sensitivityArray === null) {
            return;
        }
        for (const sensitivitySetting in sensitivityArray) {
            if (Object.prototype.hasOwnProperty.call(sensitivityArray, sensitivitySetting)) {
                this.settings.registerForChange(sensitivitySetting, callback);
            }
        }
    }

    _getType(data) {
        if (Utils.isChildValid(data, 'widget')) {
            if (data['widget'] == 'spin') {
                return new SpinSetting();
            }
            if (data['widget'] == 'color') {
                return new ColorSetting();
            }
        }
        if (data['type'] == 'boolean') {
            return new BooleanSetting();
        }
        if (data['type'] == 'integer') {
            return new IntegerSetting();
        }
        if (data['type'] == 'string') {
            return new StringSetting();
        }
        if (data['type'] == 'path') {
            return new PathSetting();
        }
        if (data['type'] == 'help') {
            return new HelpSetting();
        }
        if (data['type'] == 'shortcut') {
            return new ShortcutSetting();
        }
        return null;
    }

    _connectSettings() {
        for (const [setting, data] of this.settings.getAll()) {
            const type = this._getType(data);
            if (type === null) {
                this.logger.error(`No type for ${setting}`);
                continue;
            }
            const [valid, error] = type.validate(setting, data);
            if (!valid) {
                this.logger.error(error);
                continue;
            }
            const widget = this.builder.get_object(`${setting}-${type.get_widget()}`);
            if (widget === null) {
                this.logger.error(`No widget for ${setting}`);
                continue;
            }
            for (const template of type.additional_templates()) {
                this.builder.add_from_file(template);
            }
            if (type.get_signal() !== null) {
                widget.connect(type.get_signal(), (object) => {
                    this.settings.set(setting, type.get_value_from_widget(object));
                });
            }
            const params = {
                widget,
                setting,
                settings: this.settings,
                setting_data: data,
                builder: this.builder,
                prefsWindow: this.window
            };
            type.extra(params);
            type.update_widget(widget, this.settings.get(setting));
            this._registerSensitivity(data, () => {
                this.builder.get_object(`${setting}-${type.get_row()}`).sensitive = this._isSensitive(data);
            });
            this.builder.get_object(`${setting}-${type.get_row()}`).sensitive = this._isSensitive(data);
        }
    }

    fillPreferencesWindow(window) {
        const pages = ['general', 'display', 'priorities', 'extensions'];
        for (const page of pages) {
            window.add(this.builder.get_object(`${page}-page`));
        }
        this._connectSettings();
    }
};

/* exported init */
function init() {
    ExtensionUtils.initTranslations();
}

/* exported fillPreferencesWindow */
function fillPreferencesWindow(window) {
    const prefs = new Prefs(schema, window);
    prefs.fillPreferencesWindow(window);
}
/* vi: set expandtab tabstop=4 shiftwidth=4: */
