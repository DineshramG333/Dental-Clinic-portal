export interface SupabaseErrorLike {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}

export type SetupIssueKind = 'missing_env' | 'new_database' | 'update_needed' | 'missing_timezone';

export interface SetupIssue {
  kind: SetupIssueKind;
  visitorMessage: string;
  ownerMessage: string;
}

export function isMissingTablesError(err: SupabaseErrorLike | null | undefined): boolean {
  if (!err) return false;
  return err.code === 'PGRST205' || err.code === '42P01';
}

export function isMissingRpcError(err: SupabaseErrorLike | null | undefined): boolean {
  if (!err) return false;
  return err.code === 'PGRST202';
}

export function isOverlapError(err: SupabaseErrorLike | null | undefined): boolean {
  if (!err) return false;
  return err.code === '23P01';
}

export function getDatabaseIssue(err: SupabaseErrorLike | null | undefined): SetupIssue | null {
  if (!err) return null;
  if (isMissingTablesError(err)) {
    return {
      kind: 'new_database',
      visitorMessage: "Online booking isn't set up yet.",
      ownerMessage: 'Run the Full Setup SQL from the guide in the Supabase SQL Editor.',
    };
  }
  if (isMissingRpcError(err)) {
    return {
      kind: 'update_needed',
      visitorMessage: 'Online booking needs a database update.',
      ownerMessage:
        "This database was set up with an earlier version of the guide. Don't run the Full Setup SQL again: it can't update existing tables.",
    };
  }
  return null;
}
