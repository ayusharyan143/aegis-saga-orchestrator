import { Step } from "./Step";

export interface WorkflowDefinition {
  sagaId: string;
  steps: {
    id: string;
    action: string; 
    compensation: string; 
    [key: string]: any; // This allows capturing 'amount', 'hotelId', etc.
  }[];
}

// FIX: Updated to accept params
export type ActionHandler = (params?: any) => Promise<any>;

export class WorkflowParser {
  private registry: Map<string, ActionHandler> = new Map();

  registerAction(name: string, handler: ActionHandler) {
    this.registry.set(name, handler);
  }

  parse(definition: WorkflowDefinition): Step[] {
    const steps: Step[] = [];

    for (const stepDef of definition.steps) {
      const executeRaw = this.registry.get(stepDef.action);
      const compensateRaw = this.registry.get(stepDef.compensation);

      if (!executeRaw || !compensateRaw) {
        throw new Error(`[Parser Error] Missing handler for ${stepDef.action}`);
      }

      // Extract only the business data (params)
      const { id, action, compensation, ...params } = stepDef;

      steps.push({
        id: stepDef.id,
        // Wrap the raw handlers so they automatically receive the params from JSON
        execute: () => executeRaw(params), 
        compensate: () => compensateRaw(params),
      });
    }

    return steps;
  }
}