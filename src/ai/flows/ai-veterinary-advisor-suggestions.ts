'use server';
/**
 * @fileOverview An AI veterinary advisor that analyzes an animal's health history and symptom logs
 * to provide preventive health measures, potential diagnoses, and optimized vaccination schedules.
 *
 * - aiVeterinaryAdvisorSuggestions - A function that handles the AI veterinary advice process.
 * - AIVeterinaryAdvisorSuggestionsInput - The input type for the aiVeterinaryAdvisorSuggestions function.
 * - AIVeterinaryAdvisorSuggestionsOutput - The return type for the aiVeterinaryAdvisorSuggestions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AIVeterinaryAdvisorSuggestionsInputSchema = z.object({
  animalId: z.string().describe('The unique identifier of the animal.'),
  healthHistory: z
    .string()
    .describe('A comprehensive summary of the animal\u0027s health history, including past illnesses, treatments, and general health status.'),
  symptomLogs: z
    .string()
    .describe('Recent symptom logs for the animal, detailing any observed unusual behaviors, physical signs, or changes.'),
});
export type AIVeterinaryAdvisorSuggestionsInput = z.infer<
  typeof AIVeterinaryAdvisorSuggestionsInputSchema
>;

const AIVeterinaryAdvisorSuggestionsOutputSchema = z.object({
  preventiveMeasures: z
    .array(z.string())
    .describe('A list of suggested preventive health measures tailored to the animal\u0027s history and current status.'),
  potentialDiagnoses: z
    .array(z.string())
    .describe('A list of potential diagnoses based on the provided symptom logs and health history.'),
  vaccinationScheduleOptimizations: z
    .array(z.string())
    .describe('Recommendations for optimizing the animal\u0027s vaccination schedule.'),
});
export type AIVeterinaryAdvisorSuggestionsOutput = z.infer<
  typeof AIVeterinaryAdvisorSuggestionsOutputSchema
>;

export async function aiVeterinaryAdvisorSuggestions(
  input: AIVeterinaryAdvisorSuggestionsInput
): Promise<AIVeterinaryAdvisorSuggestionsOutput> {
  return aiVeterinaryAdvisorSuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'aiVeterinaryAdvisorSuggestionsPrompt',
  input: {schema: AIVeterinaryAdvisorSuggestionsInputSchema},
  output: {schema: AIVeterinaryAdvisorSuggestionsOutputSchema},
  prompt: `You are an AI veterinary advisor specializing in livestock health management. Your goal is to analyze an animal's health data and provide actionable advice.

Animal ID: {{{animalId}}}

Health History:
{{{healthHistory}}}

Recent Symptom Logs:
{{{symptomLogs}}}

Based on the provided health history and symptom logs, please generate:
1. Tailored preventive health measures to maintain a healthier herd and reduce reactive veterinary interventions.
2. A list of potential diagnoses for the current symptoms.
3. Optimized vaccination schedule recommendations.

Provide the output in a structured JSON format as described by the output schema.`,
});

const aiVeterinaryAdvisorSuggestionsFlow = ai.defineFlow(
  {
    name: 'aiVeterinaryAdvisorSuggestionsFlow',
    inputSchema: AIVeterinaryAdvisorSuggestionsInputSchema,
    outputSchema: AIVeterinaryAdvisorSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error('No output received from the AI veterinary advisor.');
    }
    return output;
  }
);
