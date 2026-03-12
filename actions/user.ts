// ============================================================
//  actions/user.ts — Next.js Server Actions for financial data
//
//  All actions run server-side only. They:
//    1. Verify the caller has a valid NextAuth session
//    2. Interact with Prisma (PostgreSQL)
//    3. Return plain-serialisable data to client components
//
//  Usage in a Client Component:
//    import { getFinancialProfile, updateFinancialProfile } from '@/actions/user';
//    const profile = await getFinancialProfile();
// ============================================================

'use server';

import { auth } from '../auth';
import { prisma } from '../src/lib/prisma';
import type { UserProfile } from '../src/lib/types';
import type { ActionPlanStep, FinancialProfile } from '@prisma/client';

// ── Types ─────────────────────────────────────────────────────

export type FinancialProfileWithSteps = FinancialProfile & {
    actionPlanSteps: ActionPlanStep[];
};

export interface ActionPlanStepInput {
    title: string;
    description?: string;
    impactMonthly?: number;
    priority?: number;
    category?: string;
}

export interface UpdateFinancialProfileInput {
    /** The complete UserProfile collected from intake */
    rawProfile: UserProfile;
    /** Override the StepId the user was at when they last exited */
    lastStep?: string;
    /** Whether intake is fully complete */
    intakeComplete?: boolean;
    /** Action plan steps to upsert (replaces previous plan if provided) */
    actionPlanSteps?: ActionPlanStepInput[];
}

// ── Helpers ───────────────────────────────────────────────────

/** Throw if there is no authenticated session */
async function requireSession() {
    const session = await auth();
    if (!session?.user?.id) {
        throw new Error('Unauthorised: no active session.');
    }
    return session;
}

/** Project scalar fields out of a raw UserProfile for indexed columns */
function projectFields(profile: UserProfile) {
    return {
        age:                profile.age                         ?? 22,
        retirementAge:      profile.retirementAge               ?? 65,
        currentCity:        profile.currentCity                 ?? '',
        career:             profile.career                      ?? '',
        salary:             profile.salary                      ?? 0,
        sideIncome:         profile.sideIncome                  ?? 0,
        monthlyExpenses:    Math.round(profile.derivedMonthlyExpenses ?? 0),
        housingMonthly:     profile.housingMonthly              ?? 0,
        savings:            profile.savings                     ?? 0,
        debtAmount:         profile.debtAmount                  ?? 0,
        liquidCash:         profile.liquidCash                  ?? 0,
        emergencyFundMonths: profile.emergencyFundMonths        ?? 0,
        riskProfile:        profile.riskProfile                 ?? 'moderate',
        employer401kMatch:  profile.employer401kMatch           ?? 0,
    };
}

// ── Server Actions ────────────────────────────────────────────

/**
 * Fetch the current user's FinancialProfile (with action plan steps).
 * Returns `null` if the user hasn't completed intake yet.
 */
export async function getFinancialProfile(): Promise<FinancialProfileWithSteps | null> {
    const session = await requireSession();

    return prisma.financialProfile.findUnique({
        where: { userId: session.user!.id },
        include: { actionPlanSteps: { orderBy: { priority: 'asc' } } },
    });
}

/**
 * Create or update the current user's FinancialProfile.
 * If `actionPlanSteps` is provided the entire plan is replaced.
 */
export async function updateFinancialProfile(
    input: UpdateFinancialProfileInput,
): Promise<FinancialProfileWithSteps> {
    const session = await requireSession();
    const userId = session.user!.id as string;

    const scalarFields = projectFields(input.rawProfile);

    // Upsert the profile record
    const profile = await prisma.financialProfile.upsert({
        where: { userId },
        create: {
            userId,
            ...scalarFields,
            rawProfile: input.rawProfile as object,
            lastStep:      input.lastStep      ?? 'done',
            intakeComplete: input.intakeComplete ?? false,
        },
        update: {
            ...scalarFields,
            rawProfile: input.rawProfile as object,
            ...(input.lastStep      !== undefined && { lastStep: input.lastStep }),
            ...(input.intakeComplete !== undefined && { intakeComplete: input.intakeComplete }),
        },
        include: { actionPlanSteps: { orderBy: { priority: 'asc' } } },
    });

    // Replace action plan steps when provided
    if (input.actionPlanSteps) {
        await prisma.actionPlanStep.deleteMany({
            where: { financialProfileId: profile.id },
        });

        if (input.actionPlanSteps.length > 0) {
            await prisma.actionPlanStep.createMany({
                data: input.actionPlanSteps.map((step, idx) => ({
                    financialProfileId: profile.id,
                    title:         step.title,
                    description:   step.description   ?? '',
                    impactMonthly: step.impactMonthly ?? 0,
                    priority:      step.priority      ?? idx,
                    category:      step.category      ?? 'other',
                })),
            });
        }

        // Return fresh record with updated steps
        return prisma.financialProfile.findUniqueOrThrow({
            where: { id: profile.id },
            include: { actionPlanSteps: { orderBy: { priority: 'asc' } } },
        });
    }

    return profile;
}

/**
 * Toggle the completed status of a single ActionPlanStep.
 * Returns the updated step.
 */
export async function toggleActionPlanStep(stepId: string): Promise<ActionPlanStep> {
    const session = await requireSession();
    const userId = session.user!.id as string;

    // Verify ownership — the step must belong to this user's profile
    const step = await prisma.actionPlanStep.findFirst({
        where: {
            id: stepId,
            financialProfile: { userId },
        },
    });

    if (!step) {
        throw new Error('ActionPlanStep not found or not owned by current user.');
    }

    const nowCompleted = !step.completed;

    return prisma.actionPlanStep.update({
        where: { id: stepId },
        data: {
            completed:   nowCompleted,
            completedAt: nowCompleted ? new Date() : null,
        },
    });
}

/**
 * Delete the current user's FinancialProfile completely.
 * Used when the user resets ("Start Over").
 */
export async function deleteFinancialProfile(): Promise<void> {
    const session = await requireSession();

    await prisma.financialProfile.deleteMany({
        where: { userId: session.user!.id },
    });
}
