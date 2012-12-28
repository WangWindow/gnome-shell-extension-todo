const Gtk = imports.gi.Gtk;
const Lang = imports.lang;

const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Lib = Extension.imports.lib;

const schema = "org.gnome.shell.extensions.TodoTxt";

function init() {

}

function buildPrefsWidget() {
	let prefs = new Prefs(schema);

	return prefs.buildPrefsWidget();
}

function Prefs(schema) {
	this.init(schema);
}

Prefs.prototype = {
	settings: null,

	vboxList: null,
	hboxsList: new Array(),

	init: function(schema) {
		let settings = new Lib.Settings(schema);
		this.settings = settings.getSettings();
	},

	launchFileChooser: function(caller, entryTarget, title) {
		let dialogTitle = "Select file"
		if (title != null) {
			dialogTitle = title;
		}
		let chooser = new Gtk.FileChooserDialog({
			title: dialogTitle,
			action: Gtk.FileChooserAction.OPEN,
			modal: true
		});

		chooser.add_button(Gtk.STOCK_CANCEL, 0);
		chooser.add_button(Gtk.STOCK_OPEN, 1);
		chooser.set_default_response(1);
		let filename = null;
		if (chooser.run() == 1) {
			filename = chooser.get_filename();
			if (filename) {
				log(filename);
				entryTarget.set_text(filename);
			}
		}
		chooser.destroy();
	},

	changeTextSetting: function(object, setting, value) {
		log("changeTextSetting" + setting + " to " + value.get_text());
		this.settings.set_string(setting, value.get_text());
	},

	changeBooleanSetting: function(object, pspec, setting) {
		log("changeBooleanSetting " + setting + " to " + object.active);
		this.settings.set_boolean(setting, object.active);
	},

	buildLocationSettings: function(parentContainer, text, setting, description) {
		let locationHbox = new Gtk.Box({
			orientation: Gtk.Orientation.HORIZONTAL
		});
		let locationLabel = new Gtk.Label({
			label: text,
			xalign: 0
		});
		var locationValue = new Gtk.Entry({
			hexpand: true
		});
		locationValue.set_text(this.settings.get_string(setting));
		let locationBrowse = new Gtk.Button({
			label: "Browse"
		});
		locationBrowse.connect("clicked", Lang.bind(this, this.launchFileChooser, locationValue, description));
		let locationApply = new Gtk.Button({
			label: "Apply"
		});
		locationApply.connect("clicked", Lang.bind(this, this.changeTextSetting, setting, locationValue));
		locationHbox.pack_start(locationLabel, true, true, 0);
		locationHbox.add(locationValue);
		locationHbox.add(locationBrowse);
		locationHbox.add(locationApply);

		parentContainer.add(locationHbox);
	},

	buildFilesSettings: function(parentContainer) {
		let label = new Gtk.Label({
			label: "<b>Files</b>",
			use_markup: true,
			xalign: 0
		});
		let vbox = new Gtk.Box({
			orientation: Gtk.Orientation.VERTICAL,
			margin_left: 20
		});

		this.buildLocationSettings(vbox, "Todo.txt location", "todotxt-location", "Select location of todo.txt file");
		this.buildLocationSettings(vbox, "Done.txt location", "donetxt-location", "Select location of done.txt file");

		parentContainer.add(label);
		parentContainer.add(vbox);
	},

	buildSettingsSwitch: function(parentContainer, labelText, setting) {
		let switchHbox = new Gtk.Box({
			orientation: Gtk.Orientation.HORIZONTAL
		});
		let switchLabel = new Gtk.Label({
			label: labelText,
			xalign: 0
		});
		let settingsSwitch = new Gtk.Switch({
			active: this.settings.get_boolean(setting)
		});
		settingsSwitch.connect('notify::active', Lang.bind(this, this.changeBooleanSetting, setting));
		switchHbox.pack_start(switchLabel, true, true, 0);
		switchHbox.add(settingsSwitch);
		parentContainer.add(switchHbox);
	},
	
	buildGeneralSettings: function(parentContainer) {
		let label = new Gtk.Label({
			label: "<b>General</b>",
			use_markup: true,
			xalign: 0
		});
		let vbox = new Gtk.Box({
			orientation: Gtk.Orientation.VERTICAL,
			margin_left: 20
		});

		this.buildSettingsSwitch(vbox, "Auto-archive done tasks", "auto-archive");
		this.buildSettingsSwitch(vbox, "Debug mode", "debug-mode");

		parentContainer.add(label);
		parentContainer.add(vbox);
	},

	buildPrefsWidget: function() {
		let frame = new Gtk.Box({
			orientation: Gtk.Orientation.VERTICAL,
			border_width: 10
		});

		this.buildFilesSettings(frame);
		this.buildGeneralSettings(frame);

		frame.show_all();

		return frame;
	}
}

/* vi: set expandtab tabstop=4 shiftwidth=4: */
