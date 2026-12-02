// Registers the web components from Designsystemet that the forms depend on.
// <ds-error-summary> moves focus to itself when it is added to the page, so the user is told about the errors.
// Importing only this component keeps the script small. It is safe to load on a site that already loads
// Designsystemet's web components, because a custom element is only defined once.
import "@digdir/designsystemet-web/ds-error-summary";
