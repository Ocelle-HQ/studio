/** A value of the status vocabulary. */
export type Status = "info" | "success" | "warning" | "danger" | "neutral";
/** The five values of the vocabulary, in its order. */
export declare const statuses: readonly Status[];
/** The status `value` names: itself when it is one of the five, else `"neutral"`. */
export declare function statusOf(value: string | null | undefined): Status;
