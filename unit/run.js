#!/usr/bin/gjs
const GjsUnit = imports.third_party.gjsunit.gjsunit;

// By importing here the suites, we automatically create the tests and add them to the runner
imports.unit.tests.logger;
imports.unit.tests.logDecorator;
imports.unit.tests.formatter;
imports.unit.tests.jsTextFile;

// Get the runner
if (GjsUnit.instance.run() != 0) {
	throw new Error("Not all tests run correctly. This is not really an error, just to generate an exit code != 0");
}
