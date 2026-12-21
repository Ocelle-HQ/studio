/** Defines `tag` as `constructor` unless the tag is already defined; never throws for a defined tag. */
export declare function define(tag: string, constructor: CustomElementConstructor): void;
/** Whether a `define` call's registration is running: an element constructed now is upgraded by it. */
export declare function registering(): boolean;
