// Har step ke 2 parts hote hain:
// 1. kaam karna ( execute -> flight book )
// 2. undo karna ( compensate -> flight cancel / refund )



export interface Step {
  id: string;
  execute: () => Promise<void>;
  compensate: () => Promise<void>;
}