/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Make Customers API                                                           ║
║ Customer CRUD with Job reference checks before soft deletion.                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Refuses Customer deletion when any Job still references the Customer. The check
includes soft-deleted Jobs, whose Customer references still resolve.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
makeCustomers  Build the Customer CRUD client with guarded soft deletion.
*/

import { makeCrudSupabaseClient } from '@core/cli/make-supabase-client.ts'
import { Supabase } from '@core/db/supabase.ts'
import { ApiError, checkApiError } from '@core/stdx'
import type { ApiCrudContract } from '@core/stdx'
import type { Customer } from '@domain/abstractions/customer.ts'
import { CustomerAdapter } from '@domain/adapters/customer-adapter.ts'
import { JobAdapter } from '@domain/adapters/job-adapter.ts'
import { validateCustomerCreate, validateCustomerUpdate } from '@domain/validators/customer-validator.ts'

/** Build the Customer CRUD client with guarded soft deletion. */
export const makeCustomers = (): ApiCrudContract<Customer> => {
  const customers = makeCrudSupabaseClient<Customer>({
    table: 'customers',
    adapter: CustomerAdapter,
    validator: {
      validateCreate: validateCustomerCreate,
      validateUpdate: validateCustomerUpdate
    }
  })

  return {
    ...customers,
    async delete(id) {
      const { data, error } = await Supabase.client()
        .from('jobs')
        .select(JobAdapter.id.column)
        .eq(JobAdapter.customerId.column, id)
        .limit(1)
      checkApiError(error, 'Failed to check Customer Job references', Supabase.errorToStatus)
      if (data?.length) throw new ApiError('A Customer with Jobs can only be inactivated.', 409)
      return customers.delete(id)
    }
  }
}
