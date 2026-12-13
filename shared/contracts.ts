export type TaskKind='medicine'|'measure'|'exercise'|'procedure'|'visit'|'other'
export interface CareEvent {id:string;title:string;kind:TaskKind;day:string;due:string;deadline:string;done:string|null;result:string;note:string}
export interface Preferences {owner:string;period:7|30}
export type ApiResult<T>=T|{error:string}

