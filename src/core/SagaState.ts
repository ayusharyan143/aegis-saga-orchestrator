// Ye system ka status tracker hai

// | State        | Meaning             |
// | ------------ | ------------------- |
// | PENDING      | abhi start nahi hua |
// | RUNNING      | chal raha hai       |
// | COMPLETED    | sab successful      |
// | COMPENSATING | undo chal raha hai  |
// | ABORTED      | fail ho gaya        |



export enum SagaState {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  COMPENSATING = 'COMPENSATING',
  ABORTED = 'ABORTED'
}