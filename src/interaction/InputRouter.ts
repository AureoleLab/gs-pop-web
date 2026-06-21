export type InputAction = 'orbit' | 'brush' | 'select';

export class InputRouter {
  activeAction: InputAction = 'orbit';

  setActiveAction(action: InputAction) {
    this.activeAction = action;
  }
}
