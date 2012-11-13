// This extension was developed by :
// * Baptiste Saleil http://bsaleil.org/
// * Arnaud Bonatti https://github.com/Obsidien
//
// Licence: GPLv2+

const St = imports.gi.St;
const PanelMenu = imports.ui.panelMenu;
const PopupMenu = imports.ui.popupMenu;
const Main = imports.ui.main;
const Lang = imports.lang;
const Clutter = imports.gi.Clutter;
const GLib = imports.gi.GLib;
const Gio = imports.gi.Gio;
const Shell = imports.gi.Shell;
const Extension = imports.misc.extensionUtils.getCurrentExtension();
const JsTodo = Extension.imports.jsTodoTxt;
const Lib = Extension.imports.lib;

const Gettext = imports.gettext;
const _ = Gettext.domain('todotxt').gettext;

const schema = "org.gnome.shell.extensions.TodoTxt"

// TodoTxtManager function
function TodoTxtManager(metadata)
{	
	let locales = metadata.path + "/locale";
	Gettext.bindtextdomain('todotxt', locales);

	this._init();
}

// Prototype
TodoTxtManager.prototype =
{
	schema: null,
	settings: null,
	__proto__: PanelMenu.Button.prototype,
	
    	_init: function() 
    	{			
		PanelMenu.Button.prototype._init.call(this, St.Align.START);

		this.buttonText = new St.Label({text:_("[...]")});
		this.buttonText.set_style("text-align:center;");
		this.actor.add_actor(this.buttonText);
		this.buttonText.get_parent().add_style_class_name("panelButtonWidth");
		this.schema = schema;

		let settings = new Lib.Settings(this.schema);
		this.settings = settings.getSettings();
		this.file = this.settings.get_string("todotxt-location");
			
		this._refresh();
	},

	_createNewTaskEntry: function()
	{
		this.newTask = new St.Entry(
			{
				name: "newTaskEntry",
				hint_text: _("New task..."),
				track_hover: true,
				can_focus: true
			});

		let tasksMenu = this.menu;
		let buttonText = this.buttonText;
		let varFile = this.file;

		let entryNewTask = this.newTask.clutter_text;

		entryNewTask.connect('key-press-event', function(o,e)
		{
			let symbol = e.get_key_symbol();
				if (symbol == Clutter.Return)
				{
					tasksMenu.close();
					buttonText.set_text(_("..."));
					var newTask = new JsTodo.TodoTxtItem(o.get_text());
					addTask(newTask.toString(),varFile);
			}
		});
	},

	_createTodoItem: function(line) {
					let buttonText = this.buttonText;
					let todoItem = new JsTodo.TodoTxtItem(_(line));
					let item = new PopupMenu.PopupMenuItem(todoItem.text);
					let projectsLabel = new St.Label({ text: "" });
					let varFile = this.file;
					if (todoItem.projects != null) {
						projectsLabel.set_text(todoItem.projects.join());
					}
					item.addActor(projectsLabel);
					let contextsLabel = new St.Label({ text: "" });
					if (todoItem.contexts != null) {
						contextsLabel.set_text(todoItem.contexts.join());
					}
					item.addActor(contextsLabel);
					let doneButton = new St.Button({ 
							child: new St.Icon ({
								icon_name: 'dialog-ok', 
								icon_type: St.IconType.FULLCOLOR,
								icon_size: 16})
							});
					let deleteButton = new St.Button({
							child: new St.Icon ({ 
								icon_name: 'edit-delete', 
								icon_type: St.IconType.FULLCOLOR,
								icon_size: 16})
							});
					let textClicked = line;
					deleteButton.connect('clicked', function() {
							buttonText.set_text("[...]");
							removeTask(textClicked, varFile);
					});
					item.addActor(doneButton);
					item.addActor(deleteButton);
					item.connect('activate', function(){

						editTask = new St.Entry(
						{
							name: "editTaskEntry",
							track_hover: true,
							can_focus: true
						});	
						editTask.clutter_text.insert_text(todoItem.toString(), 0);
						editTask.clutter_text.set_cursor_position(todoItem.toString().length);

						entryNewTask.set_text('');
						entryNewTask.insert_text(todoItem.toString(), 0);
//			  		buttonText.set_text(_("[...]"));
//						//removeTask(textClicked,varFile);
					});
					return item;
	},

	_refresh: function()
	{    		
		let varFile = this.file;
		let tasksMenu = this.menu;
		let buttonText = this.buttonText;

		this._createNewTaskEntry();
			
		// Clear
		tasksMenu.removeAll();
		
    		// Sync
		if (GLib.file_test(this.file, GLib.FileTest.EXISTS))
		{
			let content = Shell.get_file_contents_utf8_sync(this.file);
			
			let lines = content.toString().split('\n');
			let tasks = 0;

			for (let i=0; i<lines.length; i++)
			{
				// if not empty
				if (lines[i] != '' && lines[i] != '\n')
				{
					item = this._createTodoItem(lines[i]);
					tasksMenu.addMenuItem(item);
					tasks += 1;
				}
			}
			buttonText.set_text("[" + tasks + "]");
			if (tasks < 10) buttonText.get_parent().add_style_class_name("panelButtonWidth");
			else buttonText.get_parent().remove_style_class_name("panelButtonWidth");
		}
		else { global.logError("Todo list : Error while reading file : " + varFile); }
		
		// Separator
		this.Separator = new PopupMenu.PopupSeparatorMenuItem();
		tasksMenu.addMenuItem(this.Separator);
		
		// Bottom section
		let bottomSection = new PopupMenu.PopupMenuSection();
		
		
		bottomSection.actor.add_actor(this.newTask);
		bottomSection.actor.add_style_class_name("newTaskSection");
		tasksMenu.addMenuItem(bottomSection);
		/* tasksMenu.connect('open-state-changed', Lang.bind(this, function(menu, isOpen) {
			if (isOpen) {this.newTask.grab_key_focus();}
		}));*/ 
	},
	
	enable: function()
	{
		// Main.panel.addToStatusArea('tasks', this);  // how to destroy that correctly?
		Main.panel._rightBox.insert_child_at_index(this.actor, 0);
		Main.panel._menus.addMenu(this.menu);
		
		// Refresh menu
		let fileM = Gio.file_new_for_path(this.file);
		this.monitor = fileM.monitor(Gio.FileMonitorFlags.NONE, null);
		this.monitor.connect('changed', Lang.bind(this, this._refresh));
	},

	disable: function()
	{
		Main.panel._menus.removeMenu(this.menu);
		// Main.panel._statusArea['tasks'].destroy();
		Main.panel._rightBox.remove_actor(this.actor);
		this.monitor.cancel();
	}
}

// Remove task "text" from file "file"
function removeTask(text,file)
{
	if (GLib.file_test(file, GLib.FileTest.EXISTS))
	{
		let content = Shell.get_file_contents_utf8_sync(file);
		let tasks = content.toString().split('\n');
		let newText = "";
		
		for (let i=0; i<tasks.length; i++)
		{
			// if not corresponding
			if (tasks[i] != text)
			{
				if(tasks[i][0] != '#')
				{
					newText += tasks[i];
					newText += "\n";
				}
			}
		}
		let f = Gio.file_new_for_path(file);
		let out = f.replace(null, false, Gio.FileCreateFlags.NONE, null);
		Shell.write_string_to_stream (out, newText);
	}
	else 
	{ global.logError("Todo list : Error while reading file : " + file); }
}

// Add task "text" to file "file"
function addTask(text,file)
{
	if (GLib.file_test(file, GLib.FileTest.EXISTS))
	{
		let content = Shell.get_file_contents_utf8_sync(file);
		content = content + text + "\n";
		
		let f = Gio.file_new_for_path(file);
		let out = f.replace(null, false, Gio.FileCreateFlags.NONE, null);
		Shell.write_string_to_stream (out, content);
	}
	else 
	{ global.logError("Todo list : Error while reading file : " + file); }
}

// Init function
function init(metadata) 
{		
	return new TodoTxtManager(metadata);
}
