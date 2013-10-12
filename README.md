# lists gnome-shell extension

This expands on the todo.txt extension and allows you to manage general purpose lists in addition to a simple [todo.txt](http://todotxt.com/ "Todo.txt homepage") file all from the gnome-shell.

##Screenshots
Ungrouped mode, some tasks with projects and/or contexts, one task with high priority:

![Ungrouped todo.txt screenshot](http://lapino.be/media/todotxt.png "Todo.txt in ungrouped mode")

Grouped by projects, ungrouped tasks not in a seperate group:

![Grouped todo.txt screenshot](http://lapino.be/media/todotxt_groups.png "Todo.txt in grouped mode")

Preferences:

![Preferences screenshot](http://lapino.be/media/todotxt_prefs.png "Todo.txt preferences")

##Supported features
* Adding new tasks
* Marking tasks as completed
* Deleting tasks
* Show tasks grouped by projects or contexts
* Auto-achive of done tasks to done.txt
* Tasks are sorted by priority
* Done but not archived tasks are shown in italic text and include "archive" button
* Editing tasks
* Changes in todo.txt file via other ways are reflected in the extension
* Tasks can be shown in a specific style, based on the priority

##Installation

* Put the code in ~/.local/share/gnome-shell/extensions/lists\@nneko.b\@gmail.com/
* Execute glib-compile-schemas ~/.local/share/gnome-shell/extensions/lists\@nneko.b\@gmail.com/schemas
* Enable the extension with gnome-tweak-tool
* Configure the extension with gnome-shell-extension-preferences

##Credits
This extension uses [jsTodoTxt](https://github.com/jmhobbs/jsTodoTxt "jsTodoTxt homepage") by John Hobbs

Parts of this extension are based on:

* [Todo list](https://extensions.gnome.org/extension/162/todo-list/) by bsaleil
* [SettingsCenter](https://extensions.gnome.org/extension/341/settingscenter/) by Xes
* [todo.txt](https://bitbucket.org/bartl/todo.txt-bart.libert.gmail.com) by Bart Libert 

##Licence
Code released under GPLv2+

