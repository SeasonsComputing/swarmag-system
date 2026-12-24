/*
╔══════════════════════════════════════════════════════════════════════════════╗
║ swarmAg living style guide                                                   ║
║ Browser validation page for design tokens and common controls.               ║
╚══════════════════════════════════════════════════════════════════════════════╝

PUBLIC
───────────────────────────────────────────────────────────────────────────────
StyleGuide  Living style guide page.
*/

import { createEffect, createSignal, For } from '@solid-js'
import {
  UiAccordion,
  UiAccordionContent,
  UiAccordionItem,
  UiAccordionTrigger,
  UiAlert,
  UiAvatar,
  UiBadge,
  UiButton,
  UiCard,
  UiCheckbox,
  UiCollectionCursor,
  UiDate,
  UiDialog,
  UiField,
  UiFieldset,
  UiFooter,
  UiFormActions,
  UiInput,
  UiLayout,
  UiList,
  UiListItem,
  UiMultiSelect,
  UiPopover,
  UiProgress,
  UiRadioGroup,
  UiRadioItem,
  UiSeparator,
  UiSingleSelect,
  UiSkeleton,
  UiSpinner,
  UiTab,
  UiTable,
  UiTableBody,
  UiTableCell,
  UiTableHeader,
  UiTableRow,
  UiTabList,
  UiTabPanel,
  UiTabs,
  UiTextArea,
  UiTime,
  UiToggle,
  UiToggleGroup,
  UiToggleItem,
  UiTooltip
} from '@ux/ui'
import type { UiComponent, UiContainerProps, UiTimeProps } from '@ux/ui'

import '@ux/css'
import './style-guide.css'
import { ManagerExample } from './manager-example.tsx'
import { ReadOnlyExample } from './read-only-example.tsx'

import icon from './favicon.ico'
import logo from './swarmag-logo-wordmark.png'

import {
  ACCORDION_DEFAULT_VALUE,
  BUTTON_VARIANTS,
  COLLECTION_CURSOR_ITEMS,
  COLLECTION_CURSOR_MANY,
  COLOR_GRADIENTS,
  COLOR_SWATCHES,
  DEFAULT_SERVICES,
  EQUIPMENT,
  SERVICE_CATALOG,
  SERVICES,
  STATUSES,
  type StyleGuideCollectionItem,
  TEXT_TOKENS
} from './style-guide-fixtures.ts'

/** Style-guide specimen enumerations */
type Theme = 'dark' | 'light'
type Services = 'aerial' | 'ground'
type ServiceStatus = 'inspection' | 'ready' | 'blocked' | 'review'
type ServiceArrival = 'morning' | 'afternoon' | 'night'
type RadioValue = Services | ServiceStatus | ServiceArrival
type ViewMode = 'map' | 'list' | 'grid'
type Tab = 'assessment' | 'planning' | 'crew'
type TabScroll = Tab | 'chemicals' | 'execution' | 'reporting' | 'followup'

/** Header with theme switching for validating controls across supported themes. */
const SgHeader = (): UiComponent => {
  const [theme, setTheme] = createSignal<Theme>('dark')
  createEffect(theme, value => {
    document.documentElement.dataset.theme = value
  })
  return (
    <header data-app='style-guide-header'>
      <div data-app='style-guide-header-contents'>
        <div data-app='style-guide-header-brand'>
          <UiLayout variant='inline-fit'>
            <img data-app='style-guide-header-icon' src={icon} alt='' width={64} height={64} />
            <UiLayout gap='tight'>
              <h1 data-app='style-guide-header-title'>
                swarmAg <span data-app='style-guide-nowrap'>Style Guide</span>
              </h1>
              <p data-app='style-guide-header-subtitle'>
                Living visual validation for tokens, states, themes, and controls.
              </p>
            </UiLayout>
          </UiLayout>
        </div>
        <UiToggleGroup<Theme>
          data-app='style-guide-theme-switcher'
          value={theme()}
          onChange={setTheme}
        >
          <UiToggleItem value='dark'>Dark</UiToggleItem>
          <UiToggleItem value='light'>Light</UiToggleItem>
        </UiToggleGroup>
      </div>
    </header>
  )
}

/** Footer for the style guide. */
const SgFooter = (): UiComponent => (<UiFooter logo={logo} alt='swarmAg' />)

/** Main content area for the style guide. */
type SgMainProps = UiContainerProps
const SgMain = (props: SgMainProps): UiComponent => (
  <main data-app='style-guide-main'>
    {props.children}
  </main>
)

/** Framed style-guide section used to group related control specimens. */
type SgSectionProps = UiContainerProps & { title: string; variant?: 'tonal-light' }
const SgSection = (props: SgSectionProps): UiComponent => (
  <section data-app='style-guide-section'>
    <UiLayout gap='tight'>
      <h2>{props.title}</h2>
      <UiCard {...(props.variant ? { variant: props.variant } : { elevation: 'raised' as const })}>
        <UiLayout>
          {props.children}
        </UiLayout>
      </UiCard>
    </UiLayout>
  </section>
)

/** Color swatch used to display a color value and its token name. */
type SgSwatchProps = {
  value: string
  label: string
  token: string
}
const SgSwatch = (props: SgSwatchProps): UiComponent => (
  <figure data-app='style-guide-swatch'>
    <div data-app='style-guide-swatch-chip' style={{ background: props.value }} />
    <figcaption>
      <UiLayout gap='tight'>
        <span>{props.label}</span>
        <code>{props.token}</code>
      </UiLayout>
    </figcaption>
  </figure>
)

/** Displays a gradient value and its token name. */
type SgGradientProps = {
  value: string
  label: string
  token: string
}
const SgGradient = (props: SgGradientProps): UiComponent => (
  <figure data-app='style-guide-gradient'>
    <div data-app='style-guide-gradient-chip' style={{ background: props.value }} />
    <figcaption>
      <UiLayout gap='tight'>
        <span>{props.label}</span>
        <code>{props.token}</code>
      </UiLayout>
    </figcaption>
  </figure>
)

/** Single-page living style guide application. */
export const StyleGuide = (): UiComponent => {
  const [loading, setLoading] = createSignal(false)
  const [inputError, setInputError] = createSignal(false)
  const [assessmentDate, setAssessmentDate] = createSignal<Date | null>(null)
  const [assessmentTime, setAssessmentTime] = createSignal<UiTimeProps['value']>({
    hour: 9,
    minute: 30
  })
  const [selectError, setSelectError] = createSignal(false)
  const [selectedServices, setSelectedServices] = createSignal<string[]>(['Fertilizer', 'Seed'])
  const [selectedRow, setSelectedRow] = createSignal<string>()
  const [checkboxChecked, setCheckboxChecked] = createSignal(true)
  const [checkboxDrift, setCheckboxDrift] = createSignal(false)
  const [checkboxError, setCheckboxError] = createSignal(false)
  const [radioValue, setRadioValue] = createSignal<RadioValue>('aerial')
  const [togglePressed, setTogglePressed] = createSignal(true)
  const [viewMode, setViewMode] = createSignal<ViewMode>('map')
  const [serviceStatus, setServiceStatus] = createSignal<ServiceStatus>('ready')
  const [tab, setTab] = createSignal<Tab>('assessment')
  const [tabScroll, setTabScroll] = createSignal<TabScroll>('assessment')
  const [collectionItems, setCollectionItems] = createSignal<StyleGuideCollectionItem[]>([
    ...COLLECTION_CURSOR_ITEMS
  ])
  const [collectionCard, setCollectionCard] = createSignal<StyleGuideCollectionItem[]>([
    ...COLLECTION_CURSOR_ITEMS
  ])
  const [collectionMany, setCollectionMany] = createSignal<StyleGuideCollectionItem[]>([
    ...COLLECTION_CURSOR_MANY
  ])
  const newCollectionItem = (): StyleGuideCollectionItem => ({
    label: 'New service block',
    acreage: '',
    note: ''
  })
  const updateCollectionItem = (
    index: number,
    patch: Partial<StyleGuideCollectionItem>
  ): void => {
    setCollectionItems(
      collectionItems().map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item)
    )
  }

  return (
    <>
      <SgHeader />

      <SgMain>
        <UiLayout gap='loose'>
          <SgSection title='Typography'>
            <UiLayout gap='loose'>
              <UiFieldset legend='Typefaces'>
                <UiTable>
                  <UiTableHeader>
                    <UiTableCell>Role</UiTableCell>
                    <UiTableCell>Example</UiTableCell>
                  </UiTableHeader>
                  <UiTableBody>
                    <UiTableRow variant='section'>
                      <UiTableCell>Comfortaa</UiTableCell>
                    </UiTableRow>
                    <UiTableRow>
                      <UiTableCell>Heading</UiTableCell>
                      <UiTableCell>
                        <span data-app='style-guide-font-heading'>
                          Operations briefing schedule confirmed
                        </span>
                      </UiTableCell>
                    </UiTableRow>
                    <UiTableRow>
                      <UiTableCell>Body</UiTableCell>
                      <UiTableCell>
                        <span data-app='style-guide-font-body'>
                          Inspect field boundaries and document hazard zones
                        </span>
                      </UiTableCell>
                    </UiTableRow>
                    <UiTableRow variant='section'>
                      <UiTableCell>Lexend</UiTableCell>
                    </UiTableRow>
                    <UiTableRow>
                      <UiTableCell>Label</UiTableCell>
                      <UiTableCell>
                        <span data-app='style-guide-font-label'>Service window 06:00–09:00</span>
                      </UiTableCell>
                    </UiTableRow>
                    <UiTableRow>
                      <UiTableCell>Annotation</UiTableCell>
                      <UiTableCell>
                        <span data-app='style-guide-font-annotation'>Caption or Legend</span>
                      </UiTableCell>
                    </UiTableRow>
                    <UiTableRow>
                      <UiTableCell>UI</UiTableCell>
                      <UiTableCell>
                        <span data-app='style-guide-font-ui'>
                          Assign crew and assets for spray mission
                        </span>
                      </UiTableCell>
                    </UiTableRow>
                    <UiTableRow variant='section'>
                      <UiTableCell>Cascadia Mono</UiTableCell>
                    </UiTableRow>
                    <UiTableRow>
                      <UiTableCell>Data</UiTableCell>
                      <UiTableCell>
                        <samp>service.status = 'ready'; acres = 142</samp>
                      </UiTableCell>
                    </UiTableRow>
                  </UiTableBody>
                </UiTable>
              </UiFieldset>
              <UiFieldset legend='<h1>, <h2>, <h3>, <h4>, <h5>'>
                <h1>H1 Operations Command</h1>
                <h2>H2 Field Service Planning</h2>
                <h3>H3 Aerial Application Window</h3>
                <h4>H4 Ground Crew Assignment</h4>
                <h5>H5 Chemical Label Review</h5>
              </UiFieldset>
              <UiFieldset legend='<body>, <p>, <blockquote>'>
                <p>
                  Body copy should inherit the product typography without local component styling.
                  Weather, acreage, crew availability, and service windows remain scannable.
                </p>
                <blockquote>
                  Service logs are records of field reality and must remain clear, durable, and
                  auditable.
                </blockquote>
              </UiFieldset>
              <UiFieldset legend='<code>, <kbd>, <samp>, <pre>'>
                <p>
                  Inline code sample: <code>service.category === 'aerial-drone-services'</code>
                </p>
                <p>
                  Keyboard shortcut: Press <kbd>Ctrl+S</kbd> to save the job plan.
                </p>
                <p>
                  Job assessment bid: <samp>$14,000.00</samp>
                </p>
                <span>Block code sample:</span>
                <pre>{`const acres = 142\nconst service = 'Aerial - Fixed Wing'`}</pre>
              </UiFieldset>
            </UiLayout>
          </SgSection>

          <SgSection title='HTML'>
            <UiLayout gap='loose'>
              <UiFieldset legend='<table>, <thead>, <tbody>, <tr>, <th>, <td>'>
                <UiField
                  label='UiTable, UiTableHeader, UiTableBody, UiTableRow, UiTableCell, UiTableSection'
                  variant='caption'
                >
                  <UiTable overflow='scroll'>
                    <UiTableHeader>
                      <UiTableCell>Equipment</UiTableCell>
                      <UiTableCell>Application</UiTableCell>
                      <UiTableCell align='end'>Price</UiTableCell>
                      <UiTableCell align='end'>Cost</UiTableCell>
                    </UiTableHeader>
                    <UiTableBody>
                      <For each={EQUIPMENT}>
                        {e => (
                          <>
                            <UiTableRow variant='section'>
                              <UiTableCell>{e.section}</UiTableCell>
                            </UiTableRow>
                            <For each={e.items}>
                              {i => (
                                <UiTableRow
                                  data-app='style-guide-row'
                                  data-app-selected={selectedRow() === i.name ? 'true' : undefined}
                                  onActivate={() => setSelectedRow(i.name)}
                                >
                                  <UiTableCell>{i.name}</UiTableCell>
                                  <UiTableCell>{i.application}</UiTableCell>
                                  <UiTableCell align='end'>
                                    <samp>{i.price}</samp>
                                  </UiTableCell>
                                  <UiTableCell align='end'>
                                    <samp>{i.cost}</samp>
                                  </UiTableCell>
                                </UiTableRow>
                              )}
                            </For>
                          </>
                        )}
                      </For>
                    </UiTableBody>
                  </UiTable>
                </UiField>
              </UiFieldset>
              <UiFieldset legend='<ul>, <ol>, <li>'>
                <UiLayout variant='inline-wrap'>
                  <UiField label='UiList (default)' variant='caption'>
                    <UiList>
                      <UiListItem>Wind speed 12 km/h</UiListItem>
                      <UiListItem>Precipitation 0%</UiListItem>
                      <UiListItem>Visibility 18 km</UiListItem>
                      <UiListItem>Temperature 21°C</UiListItem>
                    </UiList>
                  </UiField>
                  <UiField label='UiList (bullet)' variant='caption'>
                    <UiList variant='bullet'>
                      <UiListItem>Lead operator certified.</UiListItem>
                      <UiListItem>Equipment pre-check.</UiListItem>
                      <UiListItem>Safety brief conducted.</UiListItem>
                      <UiListItem>Flight plan filed.</UiListItem>
                    </UiList>
                  </UiField>
                  <UiField label='UiList (numbered)' variant='caption'>
                    <UiList variant='numbered'>
                      <UiListItem>Assess site.</UiListItem>
                      <UiListItem>Plan service.</UiListItem>
                      <UiListItem>Execute work.</UiListItem>
                    </UiList>
                  </UiField>
                </UiLayout>
              </UiFieldset>
              <UiFieldset legend='<input>, <textarea>, <select>, <option>'>
                <UiLayout variant='inline-wrap'>
                  <UiField label='UiInput' for='field-name-1'>
                    <UiInput
                      name='field-name-1'
                      value='North Field'
                      error={inputError()}
                      onInput={() => undefined}
                      placeholder='Enter service location'
                    />
                  </UiField>
                  <UiField label='UiTextArea' for='application-notes-1'>
                    <UiTextArea
                      name='application-notes-1'
                      error={inputError()}
                      onInput={() => undefined}
                      value='Spray window 06:00–09:00. Wind break along west ridge; verify drift boundary before launch.'
                      placeholder='Wind break along west ridge; verify drift boundary before launch.'
                      rows={6}
                    />
                  </UiField>
                </UiLayout>
                <UiLayout variant='inline-wrap'>
                  <UiField label='UiSingleSelect' for='service-status'>
                    <UiSingleSelect
                      name='service-status'
                      placeholder='Select service status'
                      error={selectError()}
                      options={STATUSES}
                    />
                  </UiField>
                  <UiField label='UiMultiSelect' variant='caption'>
                    <UiMultiSelect
                      options={SERVICES}
                      defaultValue={[...DEFAULT_SERVICES]}
                    />
                  </UiField>
                </UiLayout>
              </UiFieldset>
            </UiLayout>
          </SgSection>

          <SgSection title='Color'>
            <UiLayout gap='loose'>
              <For each={COLOR_SWATCHES}>
                {s => (
                  <UiFieldset legend={s.legend}>
                    <UiLayout variant='inline-wrap' data-app='style-guide-color-swatches'>
                      <For each={s.colors}>
                        {c => <SgSwatch value={c.value} label={c.label} token={c.token} />}
                      </For>
                    </UiLayout>
                  </UiFieldset>
                )}
              </For>
              <UiFieldset legend='Gradients'>
                <UiLayout variant='inline-wrap' data-app='style-guide-color-gradients'>
                  <For each={COLOR_GRADIENTS}>
                    {g => <SgGradient value={g.value} label={g.label} token={g.token} />}
                  </For>
                </UiLayout>
              </UiFieldset>
              <UiFieldset legend='Text'>
                <UiLayout variant='inline-wrap' data-app='style-guide-color-text'>
                  <For each={TEXT_TOKENS}>
                    {t => (
                      <span data-app='style-guide-color-text-token' style={{ color: `var(${t})` }}>
                        {t}
                      </span>
                    )}
                  </For>
                </UiLayout>
              </UiFieldset>
            </UiLayout>
          </SgSection>

          <SgSection title='Decorations'>
            <UiLayout>
              <UiLayout variant='inline-fill'>
                <UiFieldset legend='UiAvatar'>
                  <UiAvatar>AG</UiAvatar>
                </UiFieldset>
                <UiFieldset legend='UiSpinner'>
                  <div data-app='style-guide-spinner'>
                    <UiSpinner />
                  </div>
                </UiFieldset>
              </UiLayout>
              <UiFieldset legend='UiSeparator'>
                <UiSeparator />
              </UiFieldset>
            </UiLayout>
          </SgSection>

          <SgSection title='UiButton'>
            <UiField label='Toggle loading state' for='button-loading-toggle' variant='inline'>
              <UiToggle
                id='button-loading-toggle'
                pressed={loading()}
                onClick={() => setLoading(!loading())}
              >
                Loading
              </UiToggle>
            </UiField>
            <UiFieldset legend='Variants'>
              <UiLayout variant='cluster-wrap'>
                <For each={BUTTON_VARIANTS}>
                  {b => <UiButton variant={b.variant}>{b.label}</UiButton>}
                </For>
              </UiLayout>
            </UiFieldset>
            <UiFieldset legend='Disabled and loading'>
              <UiLayout variant='inline-fit'>
                <UiButton disabled>Disabled</UiButton>
                <UiButton variant='primary' loading={loading()}>Loading</UiButton>
              </UiLayout>
            </UiFieldset>
          </SgSection>

          <SgSection title='UiInput / UiTextArea'>
            <UiField label='Toggle error state' for='input-error-toggle' variant='inline'>
              <UiToggle
                id='input-error-toggle'
                pressed={inputError()}
                onClick={() => setInputError(!inputError())}
              >
                Error
              </UiToggle>
            </UiField>
            <UiFieldset legend='Enabled'>
              <UiLayout variant='inline-wrap'>
                <UiField label='Field name' for='field-name-2'>
                  <UiInput
                    name='field-name-2'
                    value='North Field'
                    error={inputError()}
                    onInput={() => undefined}
                    placeholder='Enter service location'
                  />
                </UiField>
                <UiField label='Application notes' for='application-notes-2'>
                  <UiTextArea
                    name='application-notes-2'
                    error={inputError()}
                    onInput={() => undefined}
                    value='Spray window 06:00–09:00. Wind break along west ridge; verify drift boundary before launch.'
                    placeholder='Wind break along west ridge; verify drift boundary before launch.'
                    rows={6}
                  />
                </UiField>
              </UiLayout>
            </UiFieldset>
            <UiFieldset legend='Disabled'>
              <UiLayout variant='inline-wrap'>
                <UiField label='Disabled acreage' for='disabled-acreage'>
                  <UiInput
                    name='disabled-acreage'
                    disabled
                    value='142 acres'
                    onInput={() => undefined}
                  />
                </UiField>
                <UiField label='Disabled comments' for='disabled-comments'>
                  <UiTextArea
                    name='disabled-comments'
                    disabled
                    value='Locked after crew dispatch.'
                    onInput={() => undefined}
                    rows={6}
                  />
                </UiField>
              </UiLayout>
            </UiFieldset>
          </SgSection>

          <SgSection title='UiDate / UiTime'>
            <UiFieldset legend='Onsite assessment'>
              <UiLayout variant='inline-wrap'>
                <UiField label='Visit date' for='assessment-date' required>
                  <UiDate
                    name='assessment-date'
                    value={assessmentDate()}
                    onChange={setAssessmentDate}
                    required
                  />
                </UiField>
                <UiField label='Visit time' labelId='assessment-time-label' variant='caption' required>
                  <UiTime
                    name='assessment-time'
                    aria-labelledby='assessment-time-label'
                    value={assessmentTime()}
                    onChange={setAssessmentTime}
                    required
                  />
                </UiField>
              </UiLayout>
            </UiFieldset>
            <UiFieldset legend='Read only'>
              <UiLayout variant='inline-wrap'>
                <UiField label='Visit date' for='confirmed-assessment-date'>
                  <UiDate
                    name='confirmed-assessment-date'
                    defaultValue={new Date(2026, 11, 14)}
                    readOnly
                  />
                </UiField>
                <UiField label='Visit time' labelId='confirmed-assessment-time-label' variant='caption'>
                  <UiTime
                    name='confirmed-assessment-time'
                    aria-labelledby='confirmed-assessment-time-label'
                    defaultValue={{ hour: 14, minute: 30 }}
                    readOnly
                  />
                </UiField>
              </UiLayout>
            </UiFieldset>
          </SgSection>

          <SgSection title='UiSingleSelect / UiMultiSelect'>
            <UiField label='Toggle error state' for='select-error-toggle' variant='inline'>
              <UiToggle
                id='select-error-toggle'
                pressed={selectError()}
                onClick={() => setSelectError(!selectError())}
              >
                Error
              </UiToggle>
            </UiField>
            <UiFieldset variant='framed' legend='Single-select'>
              <UiLayout variant='inline-wrap'>
                <UiField label='Enabled select' for='service-status'>
                  <UiSingleSelect
                    name='service-status'
                    placeholder='Select service status'
                    error={selectError()}
                    options={STATUSES}
                  />
                </UiField>
                <UiField label='Disabled select' for='disabled-select'>
                  <UiSingleSelect
                    name='disabled-select'
                    disabled
                    defaultValue='Ready'
                    options={STATUSES}
                  />
                </UiField>
                <UiField label='Scrolling select' for='scrolling-select'>
                  <UiSingleSelect
                    name='scrolling-select'
                    overflow='scroll-fixed'
                    placeholder='Select a service'
                    options={SERVICE_CATALOG}
                  />
                </UiField>
              </UiLayout>
            </UiFieldset>
            <form onSubmit={event => event.preventDefault()}>
              <UiFieldset variant='framed' legend='Form controlled Single-select'>
                <UiLayout>
                  <UiField label='Controlled select' for='controlled-service-status'>
                    <UiSingleSelect
                      name='controlled-service-status'
                      placeholder='Select service status'
                      value={serviceStatus()}
                      onChange={value => setServiceStatus(value as ServiceStatus)}
                      error={selectError()}
                      options={STATUSES}
                    />
                  </UiField>
                  <UiField label='Default select' for='default-service-status'>
                    <UiSingleSelect
                      name='default-service-status'
                      placeholder='Select service status'
                      defaultValue='Ready'
                      error={selectError()}
                      options={STATUSES}
                    />
                  </UiField>
                  <UiFormActions>
                    <UiButton type='submit'>Submit</UiButton>
                  </UiFormActions>
                </UiLayout>
              </UiFieldset>
            </form>
            <UiLayout>
              <UiLayout variant='inline-fill'>
                <UiFieldset legend='Multi-select'>
                  <UiMultiSelect
                    overflow='scroll-fixed'
                    options={SERVICE_CATALOG.slice(0, 2)}
                    defaultValue={['Fertilizer']}
                  />
                </UiFieldset>
                <UiFieldset legend='Choose 1'>
                  <UiMultiSelect
                    max={1}
                    overflow='scroll-fixed'
                    options={SERVICE_CATALOG.slice(0, 10)}
                    defaultValue={['Fertilizer']}
                  />
                </UiFieldset>
              </UiLayout>
              <UiLayout variant='inline-fill'>
                <UiFieldset legend='Choose 3'>
                  <UiMultiSelect
                    max={3}
                    overflow='scroll-fixed'
                    options={SERVICE_CATALOG.slice(0, 5)}
                    value={selectedServices()}
                    onChange={setSelectedServices}
                  />
                </UiFieldset>
                <UiFieldset legend='Disabled'>
                  <UiMultiSelect
                    disabled
                    overflow='scroll-fixed'
                    options={SERVICE_CATALOG.slice(0, 7)}
                    defaultValue={['Fertilizer']}
                  />
                </UiFieldset>
              </UiLayout>
            </UiLayout>
          </SgSection>

          <SgSection title='UiField / UiFieldset / UiFormActions'>
            <UiLayout>
              <UiFieldset legend='Service details'>
                <UiLayout variant='inline-wrap'>
                  <UiField label='Field name' for='form-demo-name'>
                    <UiInput name='form-demo-name' value='North Field' onInput={() => undefined} />
                  </UiField>
                  <UiField label='Service type' for='form-demo-service'>
                    <UiSingleSelect
                      name='form-demo-service'
                      options={STATUSES}
                      placeholder='Select service type'
                    />
                  </UiField>
                </UiLayout>
                <UiField label='Field notes' for='form-demo-notes'>
                  <UiTextArea
                    name='form-demo-notes'
                    value='Spray window 06:00–09:00.'
                    onInput={() => undefined}
                    rows={3}
                  />
                </UiField>
              </UiFieldset>
              <UiFormActions>
                <UiButton variant='ghost'>Cancel</UiButton>
                <UiButton variant='primary'>Save</UiButton>
              </UiFormActions>
            </UiLayout>
          </SgSection>

          <SgSection title='UiFieldset — sections'>
            <UiLayout>
              <UiFieldset legend='Service details'>
                <UiField label='Field name' for='section-demo-name'>
                  <UiInput name='section-demo-name' value='North Field' onInput={() => undefined} />
                </UiField>
              </UiFieldset>
              <UiFieldset legend='Notes'>
                <UiField label='Field notes' for='section-demo-notes'>
                  <UiTextArea
                    name='section-demo-notes'
                    value='Spray window 06:00–09:00.'
                    onInput={() => undefined}
                    rows={3}
                  />
                </UiField>
              </UiFieldset>
            </UiLayout>
          </SgSection>

          <SgSection title='Read-only records' variant='tonal-light'>
            <ReadOnlyExample />
          </SgSection>

          <SgSection title='UiCollectionCursor'>
            <label>Navbar bare — renderNav omitted</label>
            <UiFieldset variant='framed' legend='Service blocks'>
              <UiCollectionCursor
                items={collectionItems()}
                onItemsChange={setCollectionItems}
                newItem={newCollectionItem}
                empty={{ icon: 'home', message: 'No service blocks in this sample.' }}
                confirmDelete={item => ({
                  title: item.label.trim() ? `Delete ${item.label}?` : 'Delete this item?',
                  message: 'This item will be removed from the local style-guide sample.'
                })}
                renderItem={(item, index) => (
                  <UiLayout>
                    <UiField label='Block name' for={`collection-cursor-label-${index}`}>
                      <UiInput
                        name={`collection-cursor-label-${index}`}
                        value={item.label}
                        onInput={event =>
                          updateCollectionItem(index, { label: event.currentTarget.value })}
                      />
                    </UiField>
                    <UiField label='Acres' for={`collection-cursor-acreage-${index}`}>
                      <UiInput
                        name={`collection-cursor-acreage-${index}`}
                        value={item.acreage}
                        onInput={event =>
                          updateCollectionItem(index, { acreage: event.currentTarget.value })}
                      />
                    </UiField>
                    <UiField label='Note' for={`collection-cursor-note-${index}`}>
                      <UiInput
                        name={`collection-cursor-note-${index}`}
                        value={item.note}
                        onInput={event =>
                          updateCollectionItem(index, { note: event.currentTarget.value })}
                      />
                    </UiField>
                  </UiLayout>
                )}
              />
            </UiFieldset>

            <label>Navbar wrapped in UiCard — renderNav supplied</label>
            <UiFieldset variant='framed' legend='Service blocks'>
              <UiCollectionCursor
                items={collectionCard()}
                onItemsChange={setCollectionCard}
                newItem={newCollectionItem}
                empty={{ icon: 'home', message: 'No service blocks in this sample.' }}
                confirmDelete={item => ({
                  title: item.label.trim() ? `Delete ${item.label}?` : 'Delete this item?',
                  message: 'This item will be removed from the local style-guide sample.'
                })}
                renderNav={nav => <UiCard elevation='raised'>{nav}</UiCard>}
                renderItem={(item, index) => (
                  <UiLayout gap='tight'>
                    <strong>{item.label}</strong>
                    <p>{item.acreage} acres. Item {index + 1} sits below a card-wrapped navbar.</p>
                  </UiLayout>
                )}
              />
            </UiFieldset>

            <label>Navbar bare — renderNav omitted</label>
            <UiFieldset variant='framed' legend='Service blocks'>
              <UiCollectionCursor
                items={collectionMany()}
                onItemsChange={setCollectionMany}
                newItem={newCollectionItem}
                empty={{ icon: 'home', message: 'No readout items in this sample.' }}
                confirmDelete={item => ({
                  title: item.label.trim() ? `Delete ${item.label}?` : 'Delete this item?',
                  message: 'This item will be removed from the local style-guide sample.'
                })}
                renderItem={(item, index) => (
                  <UiLayout gap='tight'>
                    <strong>{item.label}</strong>
                    <p>{item.acreage} acres. Item {index + 1} demonstrates the count readout.</p>
                  </UiLayout>
                )}
              />
            </UiFieldset>
          </SgSection>

          <SgSection title='UiCheckbox'>
            <UiFieldset variant='framed' legend='Checkbox States'>
              <UiLayout variant='cluster-wrap'>
                <UiCheckbox checked={checkboxChecked()} onChange={setCheckboxChecked}>
                  Label reviewed
                </UiCheckbox>
                <UiCheckbox checked={checkboxDrift()} onChange={setCheckboxDrift}>
                  Drift boundary verified
                </UiCheckbox>
                <UiCheckbox error checked={checkboxError()} onChange={setCheckboxError}>
                  Missing wind reading
                </UiCheckbox>
                <UiCheckbox disabled checked>Disabled complete</UiCheckbox>
              </UiLayout>
            </UiFieldset>
          </SgSection>

          <SgSection title='UiRadioGroup / UiRadioItem'>
            <UiFieldset variant='framed' legend='Radio States'>
              <UiLayout variant='cluster-wrap'>
                <UiRadioGroup value={radioValue()} onChange={setRadioValue}>
                  <UiRadioItem value='aerial'>Aerial application</UiRadioItem>
                  <UiRadioItem value='ground'>Ground machinery</UiRadioItem>
                  <UiRadioItem value='inspection'>Site inspection</UiRadioItem>
                </UiRadioGroup>
                <UiRadioGroup error defaultValue='blocked'>
                  <UiRadioItem value='ready'>Ready</UiRadioItem>
                  <UiRadioItem value='blocked'>Blocked</UiRadioItem>
                  <UiRadioItem value='review'>Needs review</UiRadioItem>
                </UiRadioGroup>
                <UiRadioGroup disabled defaultValue='night'>
                  <UiRadioItem value='morning'>Morning</UiRadioItem>
                  <UiRadioItem value='afternoon'>Afternoon</UiRadioItem>
                  <UiRadioItem value='night'>Night</UiRadioItem>
                </UiRadioGroup>
              </UiLayout>
            </UiFieldset>
          </SgSection>

          <SgSection title='UiToggle / UiToggleGroup / UiToggleItem'>
            <UiLayout variant='inline-fit'>
              <UiToggle pressed={togglePressed()} onClick={() => setTogglePressed(!togglePressed())}>
                Active crews
              </UiToggle>
              <UiToggle pressed={false}>Offline jobs</UiToggle>
            </UiLayout>
            <UiToggleGroup value={viewMode()} onChange={setViewMode}>
              <UiToggleItem value='map'>Map</UiToggleItem>
              <UiToggleItem value='list'>List</UiToggleItem>
              <UiToggleItem value='grid'>Grid</UiToggleItem>
            </UiToggleGroup>
          </SgSection>

          <SgSection title='UiTabs / UiTabList / UiTab / UiTabPanel'>
            <UiTabs value={tab()} onChange={setTab}>
              <UiTabList layout='between'>
                <UiTab value='assessment'>Assessment</UiTab>
                <UiTab value='planning'>Planning</UiTab>
                <UiTab value='crew'>Crew Assignments</UiTab>
              </UiTabList>
              <UiTabPanel value='assessment'>Walk field edges and capture hazard notes.</UiTabPanel>
              <UiTabPanel value='planning'>
                Assign crew, assets, chemicals, and service window.
              </UiTabPanel>
              <UiTabPanel value='crew'>Confirm operator roles and crew availability.</UiTabPanel>
            </UiTabs>
            <UiTabs value={tabScroll()} onChange={setTabScroll} activationMode='automatic'>
              <UiTabList>
                <UiTab value='assessment'>Assessment</UiTab>
                <UiTab value='planning'>Planning</UiTab>
                <UiTab value='crew'>Crew Assignments</UiTab>
                <UiTab value='chemicals'>Chemical Readiness</UiTab>
                <UiTab value='execution'>Execution</UiTab>
                <UiTab value='reporting'>Customer Reporting</UiTab>
                <UiTab value='followup'>Followup</UiTab>
              </UiTabList>
              <UiTabPanel value='assessment'>Walk field edges and capture hazard notes.</UiTabPanel>
              <UiTabPanel value='planning'>
                Assign crew, assets, chemicals, and service window.
              </UiTabPanel>
              <UiTabPanel value='crew'>Confirm operator roles and crew availability.</UiTabPanel>
              <UiTabPanel value='chemicals'>
                Review inventory, labels, and restricted-use status.
              </UiTabPanel>
              <UiTabPanel value='execution'>
                Record work logs and answer workflow questions.
              </UiTabPanel>
              <UiTabPanel value='reporting'>
                Assemble maps, photos, notes, and service summary.
              </UiTabPanel>
              <UiTabPanel value='followup'>
                Prepare customer report and close service record.
              </UiTabPanel>
            </UiTabs>
          </SgSection>

          <SgSection title='UiProgress'>
            <UiFieldset legend='Progress Indicators'>
              <UiLayout>
                <UiProgress value={0} />
                <UiProgress value={35} />
                <UiProgress value={68} />
                <UiProgress value={100} />
              </UiLayout>
            </UiFieldset>
          </SgSection>

          <SgSection title='UiSkeleton'>
            <UiFieldset legend='Loading Indicators'>
              <UiLayout>
                <UiSkeleton />
                <div data-app='style-guide-skeleton' data-app-width='three-quarters'>
                  <UiSkeleton />
                </div>
                <div data-app='style-guide-skeleton' data-app-width='half'>
                  <UiSkeleton />
                </div>
              </UiLayout>
            </UiFieldset>
          </SgSection>

          <SgSection title='UiBadge'>
            <UiFieldset legend='No variant'>
              <UiLayout variant='cluster-wrap'>
                <UiBadge>Default</UiBadge>
              </UiLayout>
            </UiFieldset>
            <UiFieldset legend='State Variants'>
              <UiLayout variant='cluster-wrap'>
                <UiBadge variant='success'>Success</UiBadge>
                <UiBadge variant='warning'>Warning</UiBadge>
                <UiBadge variant='danger'>Danger</UiBadge>
                <UiBadge variant='info'>Info</UiBadge>
              </UiLayout>
            </UiFieldset>
            <UiFieldset legend='Color Variants'>
              <UiLayout variant='cluster-wrap'>
                <UiBadge variant='color' color='gray'>Gray</UiBadge>
                <UiBadge variant='color' color='yellow'>Yellow</UiBadge>
                <UiBadge variant='color' color='green'>Green</UiBadge>
                <UiBadge variant='color' color='red'>Red</UiBadge>
                <UiBadge variant='color' color='blue'>Blue</UiBadge>
                <UiBadge variant='color' color='purple'>Purple</UiBadge>
                <UiBadge variant='color' color='orange'>Orange</UiBadge>
                <UiBadge variant='color' color='pink'>Pink</UiBadge>
              </UiLayout>
            </UiFieldset>
          </SgSection>

          <SgSection title='UiAlert'>
            <UiFieldset legend='Variants'>
              <UiLayout>
                <UiAlert>Service record updated by dispatch • default</UiAlert>
                <UiAlert variant='success'>
                  North Field completed and ready for customer review • success
                </UiAlert>
                <UiAlert variant='warning'>Wind speed approaching service threshold • warning</UiAlert>
                <UiAlert variant='danger'>
                  Chemical label missing required re-entry interval • danger
                </UiAlert>
                <UiAlert variant='info'>Crew assignment changed for the morning window • info</UiAlert>
              </UiLayout>
            </UiFieldset>
          </SgSection>

          <SgSection title='Secondary Windows'>
            <UiLayout variant='inline-wrap'>
              <UiFieldset legend='UiTooltip'>
                <UiLayout variant='inline-fit'>
                  <UiTooltip trigger='Hover field note' defaultOpen>
                    Verify buffer zone before aerial application.
                  </UiTooltip>
                </UiLayout>
              </UiFieldset>
              <UiFieldset legend='UiDialog'>
                <UiLayout variant='inline-fit'>
                  <UiDialog label='Dispatch' trigger='Open dispatch dialog'>
                    <UiLayout>
                      <p>Confirm crew assignment before dispatch.</p>
                    </UiLayout>
                  </UiDialog>
                </UiLayout>
              </UiFieldset>
              <UiFieldset legend='UiPopover'>
                <UiLayout variant='inline-fit'>
                  <UiPopover
                    trigger={{ icon: 'info-circled', label: 'About swarmAg', labelMode: 'visible' }}
                  >
                    <UiCard>
                      <UiLayout>
                        <img data-app='style-guide-popover-image' src={logo} alt='swarmAg' />
                        <p>Aerial and ground agricultural services, planned and run in the field.</p>
                      </UiLayout>
                    </UiCard>
                  </UiPopover>
                </UiLayout>
              </UiFieldset>
            </UiLayout>
          </SgSection>

          <SgSection title='UiAccordion'>
            <UiAccordion defaultValue={[...ACCORDION_DEFAULT_VALUE]}>
              <UiAccordionItem value='weather'>
                <UiAccordionTrigger>Weather window</UiAccordionTrigger>
                <UiAccordionContent>
                  <UiList>
                    <UiListItem>Wind speed 12 km/h — within threshold</UiListItem>
                    <UiListItem>Precipitation 0% — clear</UiListItem>
                    <UiListItem>Visibility 18 km — acceptable</UiListItem>
                    <UiListItem>Temperature 21°C — nominal</UiListItem>
                  </UiList>
                </UiAccordionContent>
              </UiAccordionItem>
              <UiAccordionItem value='crew'>
                <UiAccordionTrigger>Crew status</UiAccordionTrigger>
                <UiAccordionContent>
                  <UiList variant='numbered'>
                    <UiListItem>Lead operator certified and on-site</UiListItem>
                    <UiListItem>Equipment pre-check complete</UiListItem>
                    <UiListItem>Safety brief conducted</UiListItem>
                    <UiListItem>Flight plan filed and acknowledged</UiListItem>
                  </UiList>
                </UiAccordionContent>
              </UiAccordionItem>
              <UiAccordionItem value='compliance'>
                <UiAccordionTrigger>Compliance notes</UiAccordionTrigger>
                <UiAccordionContent>
                  <UiList variant='bullet'>
                    <UiListItem>Buffer zones confirmed</UiListItem>
                    <UiListItem>No restricted area conflicts detected</UiListItem>
                    <UiListItem>Chemical application rate within permit limits</UiListItem>
                  </UiList>
                </UiAccordionContent>
              </UiAccordionItem>
            </UiAccordion>
          </SgSection>

          <SgSection title='UiCard'>
            <UiLayout variant='inline-wrap'>
              <UiCard>
                <UiLayout>
                  <h3>Default card</h3>
                  <p>
                    Quiet interior surface — no variant. Used for form sections and guided workflow
                    sub-groups.
                  </p>
                </UiLayout>
              </UiCard>
              <UiCard decoration='gradient' elevation='raised'>
                <UiLayout>
                  <h3>Raised card</h3>
                  <p>
                    Dashboard-ready surface with gradient stripe and standard shadow elevation.
                  </p>
                </UiLayout>
              </UiCard>
              <UiCard decoration='gradient' elevation='floating'>
                <UiLayout>
                  <h3>Floating card</h3>
                  <p>
                    Primary framed container for guided flows with stronger shadow elevation.
                  </p>
                </UiLayout>
              </UiCard>
              <UiCard variant='tonal-light'>
                <UiLayout>
                  <h3>Light tonal card</h3>
                  <p>
                    The lighter region of a shared surface.
                  </p>
                </UiLayout>
              </UiCard>
              <UiCard variant='tonal-dark'>
                <UiLayout>
                  <h3>Dark tonal card</h3>
                  <p>
                    The darker region of a shared surface.
                  </p>
                </UiLayout>
              </UiCard>
            </UiLayout>
          </SgSection>

          <SgSection title='UiLayout'>
            <UiLayout variant='inline-wrap'>
              <UiFieldset legend='Stack (default)'>
                <UiLayout>
                  <UiAlert>North Field spray window confirmed.</UiAlert>
                  <UiAlert variant='success'>Crew pre-check complete.</UiAlert>
                  <UiAlert variant='success'>Crew pre-check complete.</UiAlert>
                </UiLayout>
              </UiFieldset>
              <UiFieldset legend='Stack (block-fill)'>
                <UiLayout variant='block-fill'>
                  <UiAlert>North Field spray window confirmed.</UiAlert>
                  <UiAlert variant='success'>Crew pre-check complete.</UiAlert>
                </UiLayout>
              </UiFieldset>
              <UiFieldset legend='Stack (block-fit)'>
                <UiLayout variant='block-fit'>
                  <UiBadge>Pending</UiBadge>
                  <UiBadge variant='success'>Field ready</UiBadge>
                  <UiBadge variant='warning'>Wind watch</UiBadge>
                </UiLayout>
              </UiFieldset>
            </UiLayout>
            <UiFieldset legend='Row (inline-fit)'>
              <UiLayout variant='inline-fit'>
                <UiButton>Cancel</UiButton>
                <UiButton variant='primary'>Confirm dispatch</UiButton>
              </UiLayout>
            </UiFieldset>
            <UiFieldset legend='Row (inline-fill)'>
              <UiLayout variant='inline-fill'>
                <UiButton>Aerial</UiButton>
                <UiButton>Ground</UiButton>
              </UiLayout>
            </UiFieldset>
          </SgSection>

          <SgSection title='UiChart'>
            <UiFieldset legend='Variants'>
              <UiField label='pie' variant='caption'>
                <UiSkeleton />
              </UiField>
              <UiField label='bar' variant='caption'>
                <UiSkeleton />
              </UiField>
              <UiField label='line' variant='caption'>
                <UiSkeleton />
              </UiField>
              <UiField label='spark-line' variant='caption'>
                <UiSkeleton />
              </UiField>
            </UiFieldset>
          </SgSection>
        </UiLayout>
        <SgSection title='Manager selection'>
          <ManagerExample />
        </SgSection>
      </SgMain>

      <SgFooter />
    </>
  )
}
