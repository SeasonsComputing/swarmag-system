/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ Supabase test data runner                                                    ║
║ Returns a dev or stage target's test data to its known state.                ║
╚══════════════════════════════════════════════════════════════════════════════╝

PURPOSE
───────────────────────────────────────────────────────────────────────────────
Applies test-data.sql to the linked Supabase target after approval. The file
deletes the rows it owns by their fixed ids and inserts them again, leaving
all other data in place. It runs after genesis and never against prod.

PUBLIC
───────────────────────────────────────────────────────────────────────────────
(script entry point — no exported symbols)
*/

type Target = 'dev' | 'stage'

type SupabaseProject = {
  ref: string
  name: string
  status: string
}

type SupabaseProjectsResponse = {
  projects?: SupabaseProject[]
}

const ROOT = Deno.cwd().replaceAll('\\', '/')
const TEST_DATA_PATH = `${ROOT}/source/tests/fixtures/test-data.sql`
const PROJECT_REF_PATH = `${ROOT}/supabase/.temp/project-ref`

const fail = (message: string): never => {
  console.error(`DB_TEST_DATA_FAIL: ${message}`)
  Deno.exit(1)
}

const usage = (): never => fail('Usage: deno task db-test-data --target {dev|stage}')

const commandText = async (command: string, args: string[]): Promise<string> => {
  const result = await new Deno.Command(command, { args, stdout: 'piped', stderr: 'piped' }).output()
  if (!result.success) {
    const error = new TextDecoder().decode(result.stderr).trim()
    fail(error || `${command} ${args.join(' ')} failed`)
  }
  return new TextDecoder().decode(result.stdout)
}

const parseTarget = (): Target => {
  const [flag, target, ...rest] = Deno.args
  if (flag !== '--target' || rest.length > 0) usage()
  if (target !== 'dev' && target !== 'stage') usage()
  return target as Target
}

const findTargetProject = async (target: Target): Promise<SupabaseProject> => {
  const source = await commandText('supabase', ['projects', 'list', '--output-format', 'json'])
  const projects = (JSON.parse(source) as SupabaseProjectsResponse).projects ?? []
  const names = target === 'dev' ? ['dev', 'development'] : ['stage', 'staging']
  const matches = projects.filter(project => {
    const name = project.name.toLowerCase()
    return name.includes('swarmag') && names.some(candidate => name.includes(candidate))
  })
  if (matches.length !== 1) fail(`expected one Supabase project for ${target}, found ${matches.length}`)
  return matches[0]
}

const main = async (): Promise<void> => {
  const target = parseTarget()
  const project = await findTargetProject(target)
  const linked = (await Deno.readTextFile(PROJECT_REF_PATH).catch(() => '')).trim()
  if (linked !== project.ref) {
    fail(`linked Supabase project is ${linked || 'none'}; expected ${project.ref}`)
  }

  console.log('')
  console.log('DB_TEST_DATA_TARGET')
  console.log(`TARGET=${target}`)
  console.log(`PROJECT_NAME=${project.name}`)
  console.log(`PROJECT_REF=${project.ref}`)
  console.log(`TEST_DATA=${TEST_DATA_PATH}`)
  const response = globalThis.prompt(`Type '${target}' to reset this target's test data:`)?.trim()
  if (response !== target) fail('target confirmation did not match')

  console.log('Applying test-data.sql through Supabase CLI...')
  await commandText('supabase', ['db', 'query', '--linked', '--file', TEST_DATA_PATH])
  console.log('DB_TEST_DATA=PASS')
}

await main()
