'use server';
/**
 * @fileOverview An AI-powered breeding advisor that analyzes historical reproductive data for individual animals to predict optimal breeding windows and identify potential irregularities early.
 *
 * - aiBreedingAdvisorPredictions - A function that handles the breeding prediction process.
 * - BreedingAdvisorInput - The input type for the aiBreedingAdvisorPredictions function.
 * - BreedingAdvisorOutput - The return type for the aiBreedingAdvisorPredictions function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// Input Schema
const BreedingAdvisorInputSchema = z.object({
  animalId: z.string().describe('The unique identifier for the animal.'),
  breed: z.string().optional().describe('The breed of the animal. Different breeds may have different gestation periods or reproductive patterns.'),
  currentDate: z.string().describe('The current date in YYYY-MM-DD format, used as a reference for predictions.'),
  heatCycles: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).describe('An array of observed heat cycle dates in YYYY-MM-DD format.'),
  palpations: z.array(z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('The date of the palpation in YYYY-MM-DD format.'),
    result: z.string().describe('The result of the palpation (e.g., "pregnant", "not pregnant", "early pregnancy", "resorbed").'),
    notes: z.string().optional().describe('Any additional notes from the palpation.'),
  })).describe('An array of palpation records.'),
  calvingDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).describe('An array of previous calving dates in YYYY-MM-DD format.'),
});

export type BreedingAdvisorInput = z.infer<typeof BreedingAdvisorInputSchema>;

// Output Schema
const BreedingAdvisorOutputSchema = z.object({
  optimalBreedingWindow: z.object({
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('The suggested start date for the optimal breeding window in YYYY-MM-DD format.'),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('The suggested end date for the optimal breeding window in YYYY-MM-DD format.'),
    reasoning: z.string().describe('A detailed explanation for the suggested breeding window, considering historical data and typical reproductive cycles.'),
  }).describe('The predicted optimal breeding window for the animal.'),
  potentialIrregularities: z.array(z.object({
    type: z.string().describe('The type of irregularity detected (e.g., "IrregularHeatCycle", "DelayedCalving", "AbnormalPalpationResult").'),
    description: z.string().describe('A detailed description of the identified irregularity.'),
    suggestion: z.string().describe('A suggested action or recommendation to address the irregularity.'),
  })).describe('An array of potential reproductive irregularities detected in the historical data.'),
  nextCalvingPrediction: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('The predicted next calving date if the animal is currently considered pregnant, in YYYY-MM-DD format.'),
  conceptionProbabilityFactors: z.string().describe('A summary of key factors influencing the animal\'s conception probability based on the provided data.'),
}).describe('Predictions and insights from the AI breeding advisor.');

export type BreedingAdvisorOutput = z.infer<typeof BreedingAdvisorOutputSchema>;

export async function aiBreedingAdvisorPredictions(input: BreedingAdvisorInput): Promise<BreedingAdvisorOutput> {
  return aiBreedingAdvisorFlow(input);
}

const breedingAdvisorPrompt = ai.definePrompt({
  name: 'breedingAdvisorPrompt',
  input: { schema: BreedingAdvisorInputSchema },
  output: { schema: BreedingAdvisorOutputSchema },
  prompt: `You are an AI-powered breeding advisor for a cattle farm. Your task is to analyze the provided historical reproductive data for an individual animal and generate predictions for optimal breeding windows and identify any potential irregularities.

Current Date: {{{currentDate}}}

Animal ID: {{{animalId}}}
{{#if breed}}Breed: {{{breed}}}
{{/if}}

Historical Heat Cycles (YYYY-MM-DD):
{{#each heatCycles}}- {{{this}}}
{{/each}}
{{#unless heatCycles}}No heat cycle data available.
{{/unless}}

Historical Palpations:
{{#each palpations}}- Date: {{{date}}}, Result: {{{result}}}{{#if notes}}, Notes: {{{notes}}}{{/if}}
{{/each}}
{{#unless palpations}}No palpation data available.
{{/unless}}

Historical Calving Dates (YYYY-MM-DD):
{{#each calvingDates}}- {{{this}}}
{{/each]}
{{#unless calvingDates}}No calving data available.
{{/unless}}

Based on this data, provide the following structured output:
1.  **Optimal Breeding Window**: Predict the most suitable period for breeding the animal, including a start date, an end date, and a detailed reasoning based on typical reproductive cycles (e.g., 21-day heat cycle, 283-day gestation for cattle) and the provided history.
2.  **Potential Irregularities**: Identify any anomalies or inconsistencies in the historical data, such as irregular heat cycles, prolonged calving intervals, or unusual palpation results. For each irregularity, provide its type, a description, and a suggested course of action.
3.  **Next Calving Prediction**: If the animal appears to be currently pregnant based on the latest palpation results and previous calving intervals, provide an estimated next calving date.
4.  **Conception Probability Factors**: Summarize the key factors from the historical data that would positively or negatively influence the animal\'s conception probability.

Ensure all dates are in YYYY-MM-DD format. Your output MUST strictly adhere to the provided JSON schema. If information is insufficient to provide a specific prediction (e.g., no heat cycle data), explain why in the reasoning or set the field to null/empty array if the schema allows, but always provide an explanation.`,
});

const aiBreedingAdvisorFlow = ai.defineFlow(
  {
    name: 'aiBreedingAdvisorPredictionsFlow',
    inputSchema: BreedingAdvisorInputSchema,
    outputSchema: BreedingAdvisorOutputSchema,
  },
  async (input) => {
    const { output } = await breedingAdvisorPrompt(input);
    return output!;
  }
);