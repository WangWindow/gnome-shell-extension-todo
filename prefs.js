const Gtk = imports.gi.Gtk;
const Lang = imports.lang;

const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Lib = Extension.imports.lib;

const schema = "org.gnome.shell.extensions.TodoTxt";

function init()
{

}

function buildPrefsWidget()
{
    let prefs = new Prefs(schema);

    return prefs.buildPrefsWidget();
}

function Prefs(schema)
{
    this.init(schema);
}

Prefs.prototype =
{
    settings: null,

    vboxList: null,
    hboxsList: new Array(),

    init: function(schema)
    {
		let settings = new Lib.Settings(schema);
		this.settings = settings.getSettings();
    },

	launchFileChooser: function(caller, entryTarget, title)
    {
		let dialogTitle = "Select file"
		if(title != null) {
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
		log("bla" + entryTarget);
		let filename = null;
		if (chooser.run() == 1) {
			filename = chooser.get_filename();
			log(filename);
		}
		chooser.destroy();
		entryTarget.set_text(filename);
    },

    changeTextSetting: function(object, setting, value)
    {
		this.settings.set_string(setting, value.get_text());
    },

    buildPrefsWidget: function()
    {
	let frame = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, border_width: 10 });

	let label = new Gtk.Label({ label: "<b>Files</b>", use_markup: true, xalign: 0 });
	let vbox = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, margin_left: 20 });

	let hboxTodoTxtLocation = new Gtk.Box({orientation: Gtk.Orientation.HORIZONTAL});
	let labelTodoTxtLocation = new Gtk.Label({label: "Todo.txt location", xalign: 0});
	var valueTodoTxtLocation = new Gtk.Entry({ hexpand: true });
	valueTodoTxtLocation.set_text(this.settings.get_string("todotxt-location"));
	let buttonTodoTxtLocationBrowse = new Gtk.Button({label: "Browse"});
	buttonTodoTxtLocationBrowse.connect("clicked", Lang.bind(this, this.launchFileChooser, valueTodoTxtLocation, "Select location of todo.txt file"));
	let buttonTodoTxtLocationApply = new Gtk.Button({ label: "Apply" });
	buttonTodoTxtLocationApply.connect("clicked", Lang.bind(this, this.changeTextSetting, "todotxt-location", valueTodoTxtLocation));
	hboxTodoTxtLocation.pack_start(labelTodoTxtLocation, true, true, 0);
	hboxTodoTxtLocation.add(valueTodoTxtLocation);
	hboxTodoTxtLocation.add(buttonTodoTxtLocationBrowse);
	hboxTodoTxtLocation.add(buttonTodoTxtLocationApply);

	let hboxDoneTxtLocation = new Gtk.Box({orientation: Gtk.Orientation.HORIZONTAL});
	let labelDoneTxtLocation = new Gtk.Label({label: "Done.txt location", xalign: 0});
	var valueDoneTxtLocation = new Gtk.Entry({ hexpand: true });
	valueDoneTxtLocation.set_text(this.settings.get_string("donetxt-location"));
	let buttonDoneTxtLocationBrowse = new Gtk.Button({label: "Browse"});
	buttonDoneTxtLocationBrowse.connect("clicked", Lang.bind(this, this.launchFileChooser, valueDoneTxtLocation, "Select location of done.txt file"));
	let buttonDoneTxtLocationApply = new Gtk.Button({ label: "Apply" });
	buttonDoneTxtLocationApply.connect("clicked", Lang.bind(this, this.changeTextSetting, "donetxt-location", valueDoneTxtLocation));
	hboxDoneTxtLocation.pack_start(labelDoneTxtLocation, true, true, 0);
	hboxDoneTxtLocation.add(valueDoneTxtLocation);
	hboxDoneTxtLocation.add(buttonDoneTxtLocationBrowse);
	hboxDoneTxtLocation.add(buttonDoneTxtLocationApply);

	vbox.add(hboxTodoTxtLocation);
	vbox.add(hboxDoneTxtLocation);

	frame.add(label);
	frame.add(vbox);

	frame.show_all();

	return frame;
    }
}
