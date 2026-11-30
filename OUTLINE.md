# What?
A web application that helps picking colors and design color schemes. Its interface provides a form to configure a color scheme, while a pane with HTML example content gets styled reactively with the configured color scheme. Per button, I can render a configuration block for an application based on my configured color scheme. In the beginning, I want to export for ghostty and zed

# Why?
Using colors often requires an intuitive approach to curating themes, because just using codes and scales does not make it very tangible. Also using HTML, CSS and a basic reactive styling is a very low barrier vizualization. However, such an application could also become a proper playground, so I will outline a few core abstractions.

# How?

## (non-)Requirements for picking dependencies:
- lightweight reactive CSS (/HTML) templating
- frontend only
- no special forms
- no persistence, only to ability to export/import config as JSON
- color picker in UI

The core configuration object is of the ColorScheme type as in src/types.ts

I prepared a very basic state logic that uses immutable maps to implement a state history that shall be usable in the frontend.

However, thats only the history. In order to end up reactively it may be changed to also update a signal (or another reactive object) that is exposed to the ui as the current state.

The Config Model contains these components:
- basic ANSI Coloring which is basically the "Base" Config to set the base color palette
- Layout Coloring, lower in the hierarchy with a default ANSI Color assignment that basically inherits the base color palette in the beginning. Layout is made of *areas* (editor, panels, sidebars, tabs, statusbar, buttons, selection). Each area has a complete `base` surface (`bg`, `fg`, optional `border`) plus optional per-state overrides (`hover`, `active`, `focus`, `selected`, `disabled`). Non-overridden states are *derived* from the base surface (see `src/areas.ts`, `resolveSurface`). What a state changes depends on the kind of area: panes change their border on focus, controls like tabs/buttons change bg/fg on active/hover (`AREA_SPECS`).
- Accent Coloring (primary, cursor, link) for interaction colors that belong to no area
- Status Coloring (error, warning, success, info)
- Syntax Coloring, lowest in the configuration hierarchy, same inhertiance principle

Exporters must read layout colors through `resolveSurface`; simple targets only need the base surface plus `accent`.

What the types do not reflect yet, is that for the Layout and Syntax colors, there may also be no explicit Color type object, but just a string that refers to a property of the ANSIColor scheme. Whenever an ANSI Color is defined (e.g. `blue` from the ANSIColors type), it automatically inherits that ANSI Colors explicit color definition.

In the ui this may be achieved by a dropdown list for each Layout and Syntax option to set one of the ANSI References, or "Custom" which then enables to take a string value that represents a hex color, a literal css color name as well as a color picker. Color type object creation is based on that and HSL-conversion shall be done automatically (HSL values a needed for later features).

The actual layout of the UI consists of a left pane to configure the color model and a right pane that contains just dummy HTML to live-render the configuration reactively.
At best, it should resemble some common code editor and code. And be a component, that is passed the configuration object that is currently active.
