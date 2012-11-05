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

    changeTodoTxtLocation: function(object, text)
    {
	this.settings.set_string("todotxt-location", text.get_text());
    },

    buildPrefsWidget: function()
    {
	let frame = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, border_width: 10 });

	let label = new Gtk.Label({ label: "<b>Global</b>", use_markup: true, xalign: 0 });
	let vbox = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, margin_left: 20 });



	let hboxTodoTxtLocation = new Gtk.Box({orientation: Gtk.Orientation.HORIZONTAL});
	let labelTodoTxtLocation = new Gtk.Label({label: "Todo.txt location", xalign: 0});
	let valueTodoTxtLocation = new Gtk.Entry({ hexpand: true });
	valueTodoTxtLocation.set_text(this.settings.get_string("todotxt-location"));
	let buttonTodoTxtLocation = new Gtk.Button({ label: "Apply" });
	buttonTodoTxtLocation.connect("clicked", Lang.bind(this, this.changeTodoTxtLocation, valueTodoTxtLocation));

	hboxTodoTxtLocation.pack_start(labelTodoTxtLocation, true, true, 0);
	hboxTodoTxtLocation.add(valueTodoTxtLocation);
	hboxTodoTxtLocation.add(buttonTodoTxtLocation);
	vbox.add(hboxTodoTxtLocation);

	frame.add(label);
	frame.add(vbox);

	frame.show_all();

	return frame;
    }
}
