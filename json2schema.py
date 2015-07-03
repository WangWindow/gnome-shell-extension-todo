#!/usr/bin/env python
import json, os
from lxml import etree


def load_json():
    settings_json = json.load(open('settings.json'))
    return settings_json


def get_settings(json_dict):
    settings = []
    for key, element in json_dict.iteritems():
        if element['type'] == 'category':
            try:
                del element['type']
                del element['help']
            except KeyError:
                pass
            settings.extend(get_settings(element))
        elif element['type'] == 'subcategory' or element['type'] == 'subsection':
            try:
                del element['type']
                del element['help']
            except KeyError:
                pass
            settings.extend(get_settings(element))
        else:
            settings.append([key, element])
    return settings


def jsonType2SchemaType(element):
    if element['type'] == 'string':
        return 's'
    if element['type'] == 'integer':
        return 'i'
    if element['type'] == 'path':
        return 's'
    if element['type'] == 'boolean':
        return 'b'
    if element['type'] == 'shortcut':
        return 'as'
    if element['type'] == 'dictionary':
        return element['signature']

def jsonDefault2SchemaDefault(element):
    if jsonType2SchemaType(element) == 's':
        return '\'{0}\''.format(element['default_value'])
    if element['type'] == 'shortcut':
        return etree.CDATA(element['default_value'])
    return element['default_value']


def createXmlFromSettings(settings):
    schemalist = etree.Element('schemalist', attrib={'gettext-domain': 'gnome-shell-extensions-TodoTxt'})
    schema = etree.SubElement(schemalist, 'schema', path='/org/gnome/shell/extensions/TodoTxt/', id='org.gnome.shell.extensions.TodoTxt')
    for [name, element] in settings:
        key = etree.SubElement(schema, 'key', name=name, type=jsonType2SchemaType(element))
        etree.SubElement(key, 'default').text = jsonDefault2SchemaDefault(element)
        etree.SubElement(key, 'summary').text = element['summary']

    tree = etree.ElementTree(schemalist)
    if not os.path.exists('schemas'):
        os.makedirs('schemas')
    tree.write('schemas/org.gnome.shell.extensions.TodoTxt.gschema.xml', encoding='UTF-8', pretty_print=True, xml_declaration=True)

createXmlFromSettings(get_settings(load_json()))
