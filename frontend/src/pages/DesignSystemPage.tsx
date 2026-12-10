import { Mic, Plus, Square } from 'lucide-react'
import type { ReactNode } from 'react'
import { StatCard } from '@/components/common/StatCard'
import { BlockCard } from '@/components/meeting/BlockCard'
import { SpeakerChip } from '@/components/meeting/SpeakerChip'
import { ThemeTag } from '@/components/meeting/ThemeTag'
import { TranscriptLine } from '@/components/meeting/TranscriptLine'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/components/ui/use-toast'

/**
 * Vitrine du design system : affiche chaque composant de la page Figma « Components »
 * pour les comparer visuellement à la maquette. Page de développement uniquement.
 */
const blockLabels = { validated: 'Validated', 'ai-review': 'AI · To review', live: 'Writing…' }
const sampleText =
  'We need to review the launch budget: 120 k€ are planned, but marketing now estimates 130 k€ with the TV campaign.'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-h3 text-text">{title}</h2>
      <div className="flex flex-wrap items-start gap-4">{children}</div>
    </section>
  )
}

export default function DesignSystemPage() {
  const toast = useToast()

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-10 p-6 md:p-12">
      <header>
        <h1 className="text-display">E-Réunion — Design system</h1>
        <p className="mt-2 text-body text-text-muted">
          Bleu = action principale · violet = IA · rouge = enregistrement en direct.
        </p>
      </header>

      <Section title="Typographie">
        <div className="flex flex-col gap-2">
          <p className="text-h1">Heading 1 — 26/34</p>
          <p className="text-h2">Heading 2 — 20/28</p>
          <p className="text-h3">Heading 3 — 16/24</p>
          <p className="text-body">Body — 14/22</p>
          <p className="text-small text-text-muted">Small — 13/18</p>
          <p className="text-caption">Caption — 12/16</p>
          <p className="font-mono text-caption font-normal">Mono — 00:41:52</p>
        </div>
      </Section>

      <Section title="Boutons">
        <Button><Plus />Button</Button>
        <Button size="sm"><Plus />Button</Button>
        <Button disabled><Plus />Button</Button>
        <Button variant="secondary"><Plus />Button</Button>
        <Button variant="ghost"><Plus />Button</Button>
        <Button variant="danger"><Plus />Button</Button>
        <Button variant="record"><Mic />Record</Button>
        <Button variant="record" size="sm"><Square />Stop</Button>
      </Section>

      <Section title="Badges">
        <Badge variant="success">Success</Badge>
        <Badge variant="warning">Warning</Badge>
        <Badge variant="error">Error</Badge>
        <Badge variant="info">Info</Badge>
        <Badge variant="ai">AI</Badge>
        <Badge variant="neutral">Neutral</Badge>
        <Badge variant="live">Live</Badge>
      </Section>

      <Section title="Intervenants, thèmes, avatar">
        <SpeakerChip name="Alice Dupont" color="blue" />
        <SpeakerChip name="Speaker 3" unknown onAssign={() => toast.success('Assign clicked')} />
        <ThemeTag label="Budget" color="teal" />
        <ThemeTag label="Planning" color="orange" />
        <Avatar name="Olivia Martin" />
      </Section>

      <Section title="Champs">
        <Field id="ds-email" label="Email" className="w-80">
          <Input placeholder="name@company.com" />
        </Field>
        <Field id="ds-email-error" label="Email" error="Enter a valid email address." className="w-80">
          <Input defaultValue="alice.dupont@" />
        </Field>
        <Field id="ds-disabled" label="Email" className="w-80">
          <Input disabled placeholder="Not editable" />
        </Field>
        <div className="flex w-80 flex-col gap-1.5">
          <Label htmlFor="ds-select">Language</Label>
          <Select defaultValue="fr">
            <SelectTrigger id="ds-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fr">Français</SelectItem>
              <SelectItem value="en">English</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="ds-switch" defaultChecked />
          <Label htmlFor="ds-switch">Switch</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="ds-check" defaultChecked />
          <Label htmlFor="ds-check">Checkbox</Label>
        </div>
      </Section>

      <Section title="Onglets, modale, toast">
        <Tabs defaultValue="speakers" className="w-80">
          <TabsList>
            <TabsTrigger value="speakers">Speakers</TabsTrigger>
            <TabsTrigger value="transcript">Transcript</TabsTrigger>
          </TabsList>
          <TabsContent value="speakers">Speakers panel</TabsContent>
          <TabsContent value="transcript">Transcript panel</TabsContent>
        </Tabs>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="secondary">Open dialog</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Dialog title</DialogTitle>
              <DialogDescription>Focus stays inside; Esc closes.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="secondary">Cancel</Button>
              <Button>Confirm</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Button variant="secondary" onClick={() => toast.success('Block saved')}>Toast success</Button>
        <Button variant="secondary" onClick={() => toast.error('Block not saved')}>Toast error</Button>
      </Section>

      <Section title="Stat card">
        <StatCard label="Meetings" value="24" delta="+4 vs last month" className="w-[260px]" />
      </Section>

      <Section title="Block card">
        <div className="grid w-full gap-4 md:grid-cols-2">
          {(['validated', 'ai-review', 'live'] as const).map((state) => (
            <BlockCard
              key={state}
              time="10:20 – 10:30"
              speaker={{ name: 'Alice Dupont', color: 'blue' }}
              theme={{ label: 'Budget', color: 'teal' }}
              text={sampleText}
              commentCount={2}
              referenceCount={1}
              state={state}
              labels={blockLabels}
            />
          ))}
          <BlockCard
            time="10:20 – 10:30"
            speaker={{ name: 'Alice Dupont', color: 'blue' }}
            theme={{ label: 'Budget', color: 'teal' }}
            text={sampleText}
            commentCount={2}
            referenceCount={1}
            state="validated"
            active
            labels={blockLabels}
            onClick={() => toast.success('Block clicked')}
          />
        </div>
      </Section>

      <Section title="Transcript line">
        <div className="flex w-full max-w-xl flex-col gap-4">
          <TranscriptLine
            time="00:41:52"
            speaker={{ name: 'Alice Dupont', color: 'blue' }}
            text="So for the TV spot we would need roughly 130 thousand euros in total."
          />
          <TranscriptLine
            time="00:41:58"
            speaker={{ name: 'Alice Dupont', color: 'blue' }}
            text="So for the TV spot we would need roughly 130 thousand euros in total."
            interim
          />
        </div>
      </Section>
    </main>
  )
}
