// Base class for all lenders
export abstract class LenderBase {
  abstract name: string;
  abstract callApi(step: { name: string; endpoint: string }, payload: any): Promise<any>;
}
