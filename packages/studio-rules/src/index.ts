// The entry of the package, and the one place that registers the element. The guard makes it safe to load twice.
import { StudioRulesScreen } from './elements/studio-rules-screen/studio-rules-screen.ts';

if (!customElements.get('studio-rules-screen')) {
  customElements.define('studio-rules-screen', StudioRulesScreen);
}

export { StudioRulesScreen };
export { waitingCount } from './logic/count.ts';
export type {
  Answer,
  Detail,
  Ending,
  FieldProblem,
  ItemKind,
  List,
  NoDetail,
  OpenItemDetail,
  Outcome,
  Preview,
  Project,
  Proposal,
  ProposalDetail,
  PublicVariant,
  QuestionAnswerDetail,
  QuestionDetail,
  QuestionSummary,
  Refusal,
  Result,
  RuleApproveDetail,
  RuleCheckSaveDetail,
  RuleContent,
  RuleDetail,
  RuleGiveToPublicDetail,
  RuleLink,
  RuleSaveDetail,
  RulesIntent,
  RulesIntents,
  RulesStatus,
  RulesView,
  RuleVersion,
  RuleVersionDetail,
  ShownOrder,
  Subject,
  Waiting,
} from './types.ts';
