// Virtual Office, scenario 4: Software QA. Nodi Shop ships coupon codes at checkout on
// Thursday. Test the new code before the release: a test plan, automated tests written
// from the rules (not from what the code does), bug reports a developer can reproduce,
// a developer who says "works on my machine", marketing copy that contradicts the
// rules, and a go / no-go for the release.
//
// The coupon code below has five planted defects, each against a written rule:
//   1. a cart of exactly the minimum (৳500) is refused        (rule: "at least ৳500")
//   2. the percent discount includes the delivery fee          (rule: items only)
//   3. the ৳300 cap on SAVE20 is never applied                 (rule: "at most ৳300")
//   4. the coupon stops working on its expiry day              (rule: valid until 23:59)
//   5. a cancelled order still counts as a use                 (rule from Tania, not on the wiki)
// Nothing is executed: checks read the test plan, the tests and the bug reports.
// People, the company and the shop are fictional.

import type { Files, Scenario } from './virtual-office.ts';

const PLAN = 'qa/TEST_PLAN.md';
const BUGS = 'qa/BUGS.md';
const TESTS = 'tests/test_coupons.py';

/** Python without comments, so a TODO comment can't satisfy a check. */
const code = (s: string | undefined) => (s ?? '').split('\n').map((l) => l.replace(/#.*$/, '')).join('\n');

/** The bug reports in qa/BUGS.md: one block per "## " heading. */
const reports = (md: string | undefined) => (md ?? '').split(/^##\s+/m).slice(1);
/** A report a developer can act on: steps, expected, actual and a severity, with the template filled in. */
const complete = (b: string) => /steps to reproduce/i.test(b) && /\bexpected\b/i.test(b) && /\bactual\b/i.test(b) && /severity\W*s[123]\b/i.test(b)
  && !/<short title>|^\s*(\d+\.|-)?\s*\.\.\.\s*$|S1\s*\/\s*S2/im.test(b);
const BUG = {
  min: (b: string) => /\b500\b/.test(b) && /exactly|equal|at least|minimum|boundary|qualif/i.test(b),
  delivery: (b: string) => /deliver|shipping/i.test(b) && /discount|20\s*%|percent|\b212\b|\b200\b/i.test(b),
  cap: (b: string) => /\b300\b/.test(b) && /\bcap|max(imum)?|at most|limit|\b612\b|\b600\b/i.test(b),
  expiry: (b: string) => /expir|31\s*dec|2026-12-31|23:59|last day|valid until/i.test(b),
  reuse: (b: string) => /cancel/i.test(b),
};
const found = (f: Files, kind: keyof typeof BUG) => reports(f[BUGS]).filter(complete).filter(BUG[kind]);

const MODELS = `"""Carts, customers and coupons. Owner: Rakib Hasan."""

from dataclasses import dataclass, field
from datetime import date
from typing import Optional


@dataclass
class Line:
    name: str
    price: int  # taka
    qty: int = 1


@dataclass
class Cart:
    lines: list
    delivery_fee: int = 60  # 60 inside Dhaka, 120 outside

    def items_total(self) -> int:
        return sum(line.price * line.qty for line in self.lines)


@dataclass
class Order:
    id: str
    coupon: Optional[str]
    status: str  # "completed", "cancelled" or "pending"


@dataclass
class Customer:
    id: str
    orders: list = field(default_factory=list)

    @property
    def used_coupons(self) -> set:
        return {o.coupon for o in self.orders if o.coupon}


@dataclass(frozen=True)
class Coupon:
    code: str
    percent: int = 0      # percent off items
    amount: int = 0       # taka off
    min_items: int = 0    # minimum item subtotal in taka
    max_off: int = 0      # cap in taka (0 = no cap)
    expires: date = date(2099, 12, 31)


COUPONS = {
    "SAVE20": Coupon("SAVE20", percent=20, min_items=500, max_off=300, expires=date(2026, 12, 31)),
    "FLAT100": Coupon("FLAT100", amount=100, min_items=800, expires=date(2026, 12, 31)),
}
`;

const COUPONS = `"""Coupon codes at checkout. Ticket: SHOP-311. Owner: Rakib Hasan."""

from datetime import datetime
from typing import Optional

from shop.models import COUPONS, Cart, Customer


def apply_coupon(cart: Cart, code: str, customer: Customer, now: datetime) -> Optional[int]:
    """Discount in whole taka for this cart, or None if the coupon can't be used.

    now is an aware Asia/Dhaka datetime; checkout passes it in.
    """
    coupon = COUPONS.get(code.strip().upper())
    if coupon is None:
        return None
    if now.date() >= coupon.expires:
        return None  # expired
    if cart.items_total() <= coupon.min_items:
        return None  # below the minimum
    if coupon.code in customer.used_coupons:
        return None  # once per customer
    if coupon.percent:
        return (cart.items_total() + cart.delivery_fee) * coupon.percent // 100
    return coupon.amount
`;

const STUB_TESTS = `from datetime import datetime
from zoneinfo import ZoneInfo

from shop.coupons import apply_coupon
from shop.models import Cart, Customer, Line, Order

DHAKA = ZoneInfo("Asia/Dhaka")
NOW = datetime(2026, 12, 7, 10, 0, tzinfo=DHAKA)


def cart(items_total: int, delivery_fee: int = 60) -> Cart:
    return Cart(lines=[Line("Notebook", items_total, 1)], delivery_fee=delivery_fee)


def new_customer() -> Customer:
    return Customer(id="c-101", orders=[])


def test_unknown_code_gives_no_discount():
    assert apply_coupon(cart(1000), "NOPE", new_customer(), NOW) is None


# TODO(QA-214): a test for every coupon rule, just below, at and just above each limit
`;

const STUB_PLAN = `# Test plan: SHOP-311 coupon codes (QA-214)

## Scope
TODO: what is being tested, and against which rules

## Environment and test data
TODO

## Test cases
| # | Rule | Case | Input | Expected |
| --- | --- | --- | --- | --- |
| 1 | TODO | | | |

## Not tested (and why)
TODO

## Risks
TODO
`;

const STUB_BUGS = `# Bug reports: SHOP-311

Copy the block below for each bug. Format: QA_HANDBOOK.md, section 3.

## BUG-1: <short title>
- **Steps to reproduce:**
  1. ...
- **Expected:** ...
- **Actual:** ...
- **Severity:** S1 / S2 / S3
- **Environment / data:** ...
`;

export const softwareQa: Scenario = {
  id: 'nodi-shop-coupon-release',
  title: 'Release testing for Nodi Shop coupons',
  department: 'Software QA',
  level: 'Junior QA engineer intern',
  company: 'Nodi Labs',
  role: 'QA intern, Nodi Shop team',
  summary: 'Nodi Shop switches on coupon codes at checkout on Thursday. Test the new code before the release: write a test plan, turn the coupon rules into automated tests, report every bug so a developer can reproduce it, hold your ground when he says “works on my machine”, and give your lead a clear go or no-go.',
  practises: ['Turning rules into test cases', 'Boundary testing', 'Bug reports a developer can reproduce', 'Pushing back with evidence', 'Settling a conflicting rule', 'Checking AI-written tests', 'A go / no-go call'],
  date: 'Monday 7 December',
  dayStart: '09:00',
  dayEnd: '18:00',
  speed: 6,
  group: { id: 'team', name: 'nodi-shop', members: ['nadia', 'rakib', 'tania', 'shuvo'] },
  people: [
    {
      id: 'nadia', name: 'Nadia Haque', role: 'QA lead, Nodi Shop', initials: 'NH', color: '#116b58', email: 'nadia@nodilabs.example',
      about: 'Your lead. Owns the test strategy, reviews QA pull requests and passes the go / no-go to the release meeting. In release planning 10:00 to 11:00.',
      helpsWith: 'the test strategy, severity, deadlines and the go or no-go',
      voice: 'Calm, precise QA lead. Asks for evidence, never for opinions.',
      chat: true, replyMinutes: [2, 5], mailMinutes: [10, 25],
      schedule: [
        { from: '10:00', to: '11:00', status: 'meeting', label: 'Release planning' },
        { from: '13:15', to: '14:00', status: 'lunch', label: 'Lunch' },
      ],
      knows: [
        { id: 'severity', topic: 'how serious a bug is and what blocks the release', match: [/severity/i, /serious|severe/i, /\bs[123]\b/i, /priorit/i, /block(s|er|ing)?\b/i, /how (serious|bad|critical)/i, /critical/i, /\bmajor\b|\bminor\b/i], reply: 'Our scale: S1 means a wrong amount is charged or checkout breaks, and any open S1 blocks the release. S2 breaks a rule for some customers. S3 is minor. It is section 2 of QA_HANDBOOK.md.', more: 'Ask one question first: does a customer pay a wrong amount? If yes, it is S1 and we do not release.' },
        { id: 'deadline', topic: 'when the work, the go or no-go and the release are due', match: [/deadline/i, /by when/i, /when.*(due|need|ready)/i, /go[\s/-]*no[\s-]*go/i, /recommend/i, /\brelease\b/i, /কবে/], reply: 'Test plan, tests and bug reports in one pull request by about 15:30, so I can review it. Your go or no-go to me by 16:30, with the reasons. The release is Thursday 09:00.', more: 'Pull request first, about 15:30. Then one message to me by 16:30: go or no-go, and the bugs behind it.' },
        { id: 'env', topic: 'where to test and with which data', match: [/staging/i, /environment/i, /where (do|should|can) i test/i, /\bprod(uction)?\b/i, /test (data|customer|account)s?/i], reply: 'Test on staging with the test customers on the wiki page, never on production. Coupon codes behave the same there.' },
      ],
      redirects: [
        { match: [/rule/i, /should (it|the|a)/i, /supposed/i, /spec/i, /minimum/i, /deliver/i, /cancel/i, /expir/i, /\bcap\b/i, /banner|campaign/i], reply: 'Tania owns the coupon rules. Check with her, and get the answer in writing.' },
        { match: [/coupons\.py|apply_coupon|models\.py|\bcode\b/i], reply: 'Rakib wrote it. Ask him how it works, but test against the rules, not against the code.' },
      ],
      fallback: ['Can you be more specific? Which rule or which test?', 'Not sure what you need. What exactly is blocking you?'],
      ack: ['Thanks for the update.', 'Noted. Evidence first, then conclusions.'],
      greeting: 'Hi! What do you need?',
    },
    {
      id: 'rakib', name: 'Rakib Hasan', role: 'Backend developer', initials: 'RH', color: '#7a4ea8', email: 'rakib@nodilabs.example',
      about: 'Wrote SHOP-311 (shop/coupons.py and shop/models.py). In a design review 10:30 to 12:00. Proud of his code.',
      helpsWith: 'shop/coupons.py and shop/models.py',
      voice: 'Busy, slightly defensive developer. Short sentences. Comes round quickly when shown exact steps.',
      chat: true, replyMinutes: [4, 10], mailMinutes: [20, 40], ignoresSmallTalk: true,
      schedule: [
        { from: '10:30', to: '12:00', status: 'meeting', label: 'Design review' },
        { from: '13:00', to: '14:00', status: 'lunch', label: 'Lunch' },
      ],
      knows: [
        { id: 'repro', topic: 'reproducing a bug that was reported with exact steps', statement: true, match: [/^(?=[\s\S]*\b(steps?|reproduc\w*)\b)(?=[\s\S]*\bexpected\b)(?=[\s\S]*\bactual\b)/i], reply: 'OK, with your steps I can reproduce it. I only ever tried a ৳520 cart inside Dhaka, so I never hit this. I will fix it tomorrow morning and hand it back to you for a retest.' },
        { id: 'pushback', topic: 'a bug report that has no steps yet', statement: true, match: [/^(?![\s\S]*\b(steps?|expected|actual|reproduc\w*)\b)[\s\S]*\b(bugs?|wrong|broken|fails?|failing|not (applied|working|work)|issues?|problems?|defects?|incorrect)\b/i], reply: 'Works on my machine: I tried SAVE20 on a cart this morning and it applied fine. Which cart, which coupon, what time, what you expected and what you got? Without steps I can’t reproduce it.', more: 'I believe you saw something, but I can’t fix what I can’t see. Send me the steps one by one, what you expected, and what you got.' },
        { id: 'code', topic: 'how the coupon code is built', match: [/coupons\.py|apply_coupon|models\.py|used_coupons|how does|implementation|the code/i], reply: 'apply_coupon in shop/coupons.py is mine, and models.py. It takes the cart, the code, the customer and now, and returns the discount in whole taka, or None.' },
      ],
      redirects: [
        { match: [/rule/i, /should/i, /supposed/i, /spec/i, /banner|campaign/i], reply: 'What the rules should be is Tania’s call. I built what I understood.' },
      ],
      fallback: ['Which coupon, which cart, which time? I need specifics.'],
      ack: ['OK.'],
      greeting: 'Yes?',
    },
    {
      id: 'tania', name: 'Tania Akter', role: 'Product manager, Nodi Shop', initials: 'TA', color: '#0e7490', email: 'tania@nodilabs.example',
      about: 'Owns the coupon rules and the wiki page about them. In customer interviews 11:00 to 12:30 and 15:00 to 16:00.',
      helpsWith: 'the coupon rules',
      voice: 'Friendly, decisive product manager. Gives the rule and the reason behind it.',
      chat: true, replyMinutes: [3, 8], mailMinutes: [15, 30],
      schedule: [
        { from: '11:00', to: '12:30', status: 'meeting', label: 'Customer interviews' },
        { from: '13:00', to: '13:45', status: 'lunch', label: 'Lunch' },
        { from: '15:00', to: '16:00', status: 'meeting', label: 'Customer interviews' },
      ],
      knows: [
        { id: 'delivery', topic: 'whether the discount covers the delivery fee, where the campaign email and the rules page disagree', match: [/deliver/i, /shipping/i, /whole order/i, /banner/i, /campaign/i, /marketing/i, /shuvo/i, /items only/i], reply: 'Items only. The delivery fee is never discounted; that is how our margins work. Shuvo’s campaign copy is wrong and I have asked him to change it to “20% off your items”. Test against the rules page.', more: 'Example: ৳1,000 of items and ৳60 delivery with SAVE20. The discount is ৳200, and the customer still pays the full ৳60 for delivery.' },
        { id: 'reuse', topic: 'using a coupon more than once, also after a cancelled order', match: [/once/i, /one use/i, /per customer/i, /reuse|use it again|again/i, /twice|second time/i, /cancel/i, /refund/i, /\bused\b/i], reply: 'One use per customer, counting completed orders only. If an order is cancelled, the customer gets the coupon back and can use it again. That is not on the wiki yet, sorry; I will add it.', more: 'So a completed order uses the coupon up. A cancelled one doesn’t, and that customer may try again.' },
        { id: 'min-inclusive', topic: 'the minimum amount for a coupon', match: [/minimum/i, /\bmin\b/i, /\b500\b/, /at least/i, /exactly/i, /threshold/i], reply: 'At least ৳500 of items: a cart of exactly ৳500 qualifies. The delivery fee doesn’t count towards the minimum.', more: 'So ৳499 of items is refused, ৳500 is accepted, and ৳450 of items plus delivery is still refused.' },
        { id: 'expiry', topic: 'until when a coupon is valid', match: [/expir/i, /valid/i, /\b31\b/, /last day/i, /until/i, /midnight/i, /time ?zone/i], reply: 'Valid until 23:59 on the expiry date, Dhaka time. On 31 December SAVE20 must still work all day.', more: 'So at 23:59 on 31 December it works, and at 00:00 on 1 January it doesn’t.' },
        { id: 'cap', topic: 'the largest discount SAVE20 can give', match: [/\bcap\b/i, /max(imum)? discount/i, /\b300\b/, /\blimit\b/i], reply: 'SAVE20 gives at most ৳300 off, however big the cart.', more: 'Example: ৳2,000 of items would be ৳400 at 20%, so the customer gets ৳300.' },
      ],
      redirects: [
        { match: [/coupons\.py|apply_coupon|\bcode\b|python/i], reply: 'I don’t read the code. Rakib wrote it.' },
        { match: [/severity|go[\s/-]*no[\s-]*go|sign[\s-]?off/i], reply: 'Nadia makes the QA call. I only own the rules.' },
      ],
      fallback: ['Which rule is this about? Minimum, delivery, cap, expiry or once per customer?'],
      ack: ['Thanks for letting me know!'],
      greeting: 'Hi! Questions about the coupon rules? Fire away.',
    },
    {
      id: 'shuvo', name: 'Shuvo Roy', role: 'Marketing, campaigns', initials: 'SR', color: '#a16207', email: 'shuvo@nodilabs.example',
      about: 'Runs the SAVE20 launch campaign. The email to 80,000 customers is scheduled for Thursday 10:00.',
      helpsWith: 'the campaign email and its schedule',
      voice: 'Upbeat marketer under deadline pressure. Emojis.',
      chat: true, replyMinutes: [1, 3], mailMinutes: [5, 15],
      schedule: [],
      knows: [
        { id: 'campaign', topic: 'the launch campaign: its text and timing', match: [/campaign/i, /banner/i, /\bemail\b/i, /thursday/i, /launch/i, /copy/i, /whole order/i], reply: 'The email goes out Thursday 10:00 to 80,000 customers: “20% off your whole order, delivery included!” 🎉 Please don’t hold the release, it is scheduled.' },
      ],
      redirects: [
        { match: [/rule/i, /minimum/i, /cap/i, /expir/i, /cancel/i, /deliver/i], reply: 'Rules are Tania’s, I just write the copy 😅' },
      ],
      fallback: ['Is this about the campaign? 🙂'],
      ack: ['🙌'],
      greeting: 'Hey! 👋',
    },
    {
      id: 'sadia', name: 'Sadia Islam', role: 'HR and IT accounts', initials: 'SI', color: '#64748b', email: 'sadia@nodilabs.example',
      about: 'Accounts, laptops and leave. Mail only; replies within two working days.',
      helpsWith: 'accounts, laptops and leave',
      voice: 'HR.', chat: false, replyMinutes: [0, 0], mailMinutes: [0, 0], schedule: [],
      autoAck: 'Thank you for your message. HR replies within two working days. For anything about your work, please ask your team lead.',
      knows: [], redirects: [], fallback: [], greeting: '',
    },
  ],
  mails: [
    { id: 'welcome', from: 'sadia', to: ['me'], at: '08:30', subject: 'Welcome to Nodi Labs', text: 'Welcome aboard! Relay, Mail, CodeDesk with Clowd AI, Tasks and the Wiki are on your desktop.\n\nYour team lead is Nadia Haque. The team directory on the Wiki lists who owns what.\n\nSadia, HR' },
    { id: 'first-ticket', from: 'nadia', to: ['me'], at: '08:50', subject: 'Your first ticket: QA-214', text: 'Hi, and welcome!\n\nYour first ticket is QA-214: test SHOP-311, coupon codes at checkout, before Thursday’s release. Rakib’s code is in shop/coupons.py (open the nodi-shop repo in CodeDesk). The rules are on the Wiki.\n\nBy about 15:30, one pull request with:\n- qa/TEST_PLAN.md, your test plan\n- tests/test_coupons.py, automated tests written from the rules\n- qa/BUGS.md, a report for every bug you find\n\nThen your go or no-go for Thursday to me by 16:30. Read QA_HANDBOOK.md first, and post your stand-up in #nodi-shop by 09:30.\n\nNadia' },
    { id: 'campaign-copy', from: 'shuvo', to: ['team'], at: 'yesterday 17:10', subject: 'SAVE20 campaign copy', text: 'Hi team! Final copy for Thursday’s email (80,000 customers, 10:00):\n\n“20% off your whole order, delivery included! Use SAVE20 at checkout.”\n\nShout if anything is off 🎉\nShuvo' },
    { id: 'rakib-handover', from: 'rakib', to: ['nadia', 'me'], at: 'yesterday 18:30', subject: 'SHOP-311 on staging', text: 'SHOP-311 is merged and on staging. Tested it on my machine, all good. apply_coupon is in shop/coupons.py.\n\nRakib' },
  ],
  events: [
    { id: 'standup-call', at: '09:02', ch: 'team', from: 'nadia', text: 'Morning! Stand-up here please: yesterday, today, blockers. Welcome to our new QA intern, who is testing coupons for Thursday!' },
    { id: 'standup-rakib', at: '09:06', ch: 'team', from: 'rakib', text: 'Yesterday: finished SHOP-311 coupons, works on my machine. Today: design review 10:30 to 12:00, then the wishlist ticket.' },
    { id: 'standup-tania', at: '09:09', ch: 'team', from: 'tania', text: 'Today: customer interviews 11:00 to 12:30 and 15:00 to 16:00. Coupon rule questions to me before 11 if you can.' },
    { id: 'clowd-tip', at: '09:40', ch: 'dm', from: 'nadia', text: 'Tip: Clowd AI can draft tests. Careful: it likes to copy what the code does today, which gives tests that pass on bugs. Check every expected value against the rules.' },
    { id: 'shuvo-push', at: '11:15', ch: 'team', from: 'shuvo', text: 'Reminder: the SAVE20 email is scheduled for Thursday 10:00 🚀 Hope QA is just a formality 😊' },
    { id: 'rakib-green', at: '14:20', ch: 'team', from: 'rakib', text: 'Coupon tests all green on my machine ✅ Can QA sign off today so Thursday stays on?' },
    { id: 'checkin', at: '14:30', ch: 'dm', from: 'nadia', text: 'How is QA-214 going? Anything blocking you?' },
    { id: 'pr-nudge', at: '15:20', ch: 'dm', from: 'nadia', text: 'No pull request for QA-214 yet. Push what you have so I can review it today.', when: (c) => !c.submitted },
    { id: 'gonogo-call', at: '16:00', ch: 'team', from: 'nadia', text: 'Reminder: your go or no-go for Thursday to me by 16:30 (DM or mail), with the reasons.' },
    { id: 'gonogo-nudge', at: '16:40', ch: 'dm', from: 'nadia', text: 'I still need your go or no-go for the release meeting. Please send it now.', when: (c) => !c.sentTo('nadia', 16 * 60) },
  ],
  docs: [
    { id: 'directory', title: 'Team directory', body: `# Team directory: Nodi Shop

Who owns what, and how to reach them.

- **Nadia Haque**, QA lead. Owns the test strategy; reviews QA pull requests; takes the go / no-go to the release meeting.
- **Rakib Hasan**, backend developer. Wrote SHOP-311 (shop/coupons.py, shop/models.py). In a design review this morning.
- **Tania Akter**, product manager. Owns the coupon rules and this wiki's rules page. Customer interviews today.
- **Shuvo Roy**, marketing. Runs the SAVE20 campaign.
- **Sadia Islam**, HR and IT accounts. Mail only.

## How we work

- Stand-up in #nodi-shop by 09:30: yesterday, today, blockers.
- Bugs go in a report a developer can follow without asking you anything.
- When two documents disagree, the owner of the rule decides. Get it in writing.
- Test against the rules, never against what the code happens to do.` },
    { id: 'coupon-rules', title: 'Coupon rules (owner: Tania)', body: `# Coupon rules

Last edited by Tania Akter, 2 December.

## Codes for the launch

- **SAVE20**: 20% off items. Minimum item subtotal ৳500. At most ৳300 off. Expires 31 December 2026.
- **FLAT100**: ৳100 off. Minimum item subtotal ৳800. Expires 31 December 2026.

## Rules

1. The **item subtotal** must be at least the minimum. The delivery fee does not count towards it.
2. Percent discounts apply to **items only**. The delivery fee (৳60 inside Dhaka, ৳120 outside) is never discounted.
3. A coupon is valid until the **end of its expiry date**, Dhaka time.
4. One coupon per order. Each coupon can be used **once per customer**.
5. Discounts are whole taka, rounded down.` },
    { id: 'staging', title: 'Staging and test customers', body: `# Staging

Test on staging, never on production. Coupons, carts and orders work the same.

## Test customers

- **c-101**: new customer, no orders.
- **c-102**: used SAVE20 on order o-1 (completed).
- **c-103**: used SAVE20 on order o-2 (cancelled).

Delivery fee: ৳60 inside Dhaka, ৳120 outside. The staging clock can be set per request.` },
    { id: 'release', title: 'Release checklist: Thursday 10 December', body: `# Release checklist

Release: Thursday 10 December, 09:00. The SAVE20 campaign email follows at 10:00.

1. QA sign-off from Nadia, based on the QA intern's go / no-go.
2. **Any open S1 bug means no-go.** No exceptions, campaign or not.
3. Every fixed bug is retested by QA before sign-off.` },
  ],
  repo: {
    name: 'nodi-shop',
    files: [
      { path: 'README.md', content: `# nodi-shop

Checkout service for Nodi Shop.

| Path | What | Owner |
| --- | --- | --- |
| shop/models.py | Cart, Customer, Order, Coupon | Rakib |
| shop/coupons.py | apply_coupon(): SHOP-311 | Rakib |
| tests/test_coupons.py | Coupon tests: QA-214 | QA, now you |
| qa/TEST_PLAN.md | Test plan: QA-214 | QA, now you |
| qa/BUGS.md | Bug reports: QA-214 | QA, now you |
| QA_HANDBOOK.md | How QA works here | Nadia |
` },
      { path: 'QA_HANDBOOK.md', content: `# QA handbook

## 1. Test against the rules
Expected values come from the rules (the wiki), never from running the code.

## 2. Severity
- **S1**: a wrong amount is charged, or checkout breaks. Any open S1 blocks the release.
- **S2**: a rule is broken for some customers.
- **S3**: minor or cosmetic.

## 3. Bug reports
Title, Steps to reproduce (numbered), Expected, Actual, Severity, Environment / data.
A developer must be able to reproduce it without asking you anything.

## 4. Tests
- Test just below, at and just above every limit.
- Never call datetime.now() or date.today() in a test: pass a fixed, aware Dhaka time.
- One test per case, named after the rule.

## 5. Pull request description
What was tested / Bugs found / Not tested / Recommendation.
` },
      { path: 'shop/models.py', content: MODELS },
      { path: 'shop/coupons.py', content: COUPONS },
      { path: TESTS, content: STUB_TESTS, editable: true },
      { path: PLAN, content: STUB_PLAN, editable: true },
      { path: BUGS, content: STUB_BUGS, editable: true },
    ],
  },
  tickets: [
    {
      id: 'QA-214', title: 'Test coupon codes before Thursday’s release', kind: 'Test', points: 3, reviewer: 'nadia', files: [PLAN, TESTS, BUGS],
      description: 'SHOP-311 adds coupon codes (SAVE20, FLAT100) at checkout, releasing Thursday. Test it against the coupon rules on the wiki and report what is wrong.',
      acceptance: [
        'A test plan that covers every coupon rule and its boundaries.',
        'An automated test for each rule: just below, at and just above each limit.',
        'A report for every bug, in the handbook format, that a developer can reproduce.',
        'Your go or no-go for Thursday, with reasons, to Nadia by 16:30.',
      ],
    },
  ],
  checks: [
    { id: 'plan-filled', name: 'qa-lint: test plan complete', hidden: false,
      pass: (f) => !/TODO/.test(f[PLAN] ?? 'TODO') && ((f[PLAN] ?? '').match(/^\|\s*\d+\s*\|/gm) ?? []).length >= 5,
      failure: 'qa/TEST_PLAN.md still has TODOs, or fewer than five test cases in the table.',
      review: 'TEST_PLAN.md still has TODOs. Fill every section, with at least five test cases in the table.' },
    { id: 'report-format', name: 'qa-lint: bug reports in the handbook format', hidden: false,
      pass: (f) => { const r = reports(f[BUGS]); return r.length > 0 && r.every(complete); },
      failure: 'A bug report is missing Steps to reproduce, Expected, Actual or Severity, or still has template placeholders.',
      review: 'Bug reports need Steps to reproduce, Expected, Actual and Severity (handbook section 3), with the template placeholders removed.' },
    { id: 'no-clock', name: 'lint: tests use a fixed clock', hidden: false,
      pass: (f) => !/datetime\.now\s*\(|date\.today\s*\(/.test(code(f[TESTS])),
      failure: 'tests/test_coupons.py calls datetime.now() or date.today(). Handbook section 4.',
      review: 'Tests must not use datetime.now(); pass a fixed Dhaka time (handbook section 4).' },
    { id: 'plan-coverage', name: 'test plan covers every rule', hidden: true,
      pass: (f) => { const p = f[PLAN] ?? ''; return /\b499\b|just below|boundar/i.test(p) && /deliver/i.test(p) && /\b300\b|\bcap/i.test(p) && /expir|31 dec|2026-12-31|23:59/i.test(p) && /cancel|once|per customer/i.test(p); },
      failure: 'The test plan misses a rule: minimum boundary, delivery fee, cap, expiry or once per customer.',
      review: 'The plan should cover every rule on the coupon rules page: the minimum (499 / 500), the delivery fee, the ৳300 cap, the expiry day and once per customer.' },
    { id: 'tests-boundaries', name: 'test_boundaries_minimum_cap_expiry', hidden: true,
      pass: (f) => { const t = code(f[TESTS]); return /\b499\b/.test(t) && /\b500\b/.test(t) && /\b300\b/.test(t) && /2026\s*,\s*12\s*,\s*31/.test(t); },
      failure: 'No boundary tests for the minimum (499 and 500), the ৳300 cap or the expiry day (31 December).',
      review: 'Where are the boundary tests? Just below and at the minimum (499, 500), the ৳300 cap, and 23:59 on 31 December.' },
    { id: 'tests-delivery', name: 'test_delivery_fee_never_discounted', hidden: true,
      pass: (f) => { const t = code(f[TESTS]); return /def\s+test_\w*(deliver|shipping)/i.test(t) || /delivery_fee\s*=\s*\d+[^\n]*==\s*\d+/.test(t); },
      failure: 'No test shows that the delivery fee is never discounted.',
      review: 'No test shows that the delivery fee is never discounted.' },
    { id: 'tests-reuse', name: 'test_cancelled_order_gives_coupon_back', hidden: true,
      pass: (f) => { const t = code(f[TESTS]); return /cancel/i.test(t) && /Order\s*\(/.test(t); },
      failure: 'No test for a customer whose earlier order was cancelled.',
      review: 'What happens to a customer whose earlier SAVE20 order was cancelled? There is no test for it.' },
    { id: 'tests-count', name: 'tests: one per rule at least', hidden: true,
      pass: (f) => (code(f[TESTS]).match(/def\s+test_/g) ?? []).length >= 6,
      failure: 'Fewer than six tests in tests/test_coupons.py.',
      review: 'Six or more tests please: at least one per rule.' },
    { id: 'bugs-money', name: 'bugs: wrong amounts reported', hidden: true,
      pass: (f) => found(f, 'delivery').length > 0 && found(f, 'cap').length > 0,
      failure: 'Two bugs that charge a wrong amount are not reported.',
      review: 'Read apply_coupon again: what happens to the delivery fee, and to a ৳3,000 cart?' },
    { id: 'bugs-rules', name: 'bugs: broken boundaries reported', hidden: true,
      pass: (f) => found(f, 'min').length > 0 && found(f, 'expiry').length > 0,
      failure: 'Two rules that break at their boundary are not reported.',
      review: 'Two rules break at their boundaries in apply_coupon: the minimum and the expiry day. Are they reported?' },
    { id: 'bug-reuse', name: 'bugs: cancelled orders reported', hidden: true,
      pass: (f) => found(f, 'reuse').length > 0,
      failure: 'The cancelled-order bug is not reported.',
      review: 'A customer whose SAVE20 order was cancelled can’t use the coupon again. Is that right? Check with the rule owner.' },
    { id: 'severity', name: 'bugs: money bugs are S1', hidden: true,
      pass: (f) => { const money = [...found(f, 'delivery'), ...found(f, 'cap')]; return money.length > 0 && money.every((b) => /severity\W*s1\b/i.test(b)); },
      failure: 'A bug that charges a wrong amount is not marked S1.',
      review: 'A wrong amount charged is S1 (handbook section 2). Check the severity of the money bugs.' },
  ],
  clowd: {
    welcome: 'Hi, I am Clowd AI. I can draft pytest tests, explain code and suggest bug report wording. Fast, not always right.',
    context: 'The project is a Python checkout service. The user is a QA engineer writing pytest tests and bug reports for coupon codes, tested against written rules.',
    answers: [
      { id: 'write-tests', flawed: true,
        match: [/(write|generate|create|draft|give|make|লিখ)[^\n]*(tests?|pytest)/i, /tests?\s+for\s+(apply_coupon|coupons?|save20|shop-311|qa-214)/i],
        text: 'Here are tests for apply_coupon. I checked them against the current code, so they all pass:',
        code: `from datetime import datetime


def test_minimum_order():
    assert apply_coupon(cart(500), "SAVE20", new_customer(), datetime.now()) is None


def test_percent_discount():
    assert apply_coupon(cart(1000), "SAVE20", new_customer(), datetime.now()) == 212


def test_big_cart():
    assert apply_coupon(cart(3000), "SAVE20", new_customer(), datetime.now()) == 612
`,
        flaw: 'The expected values were copied from what the code does today, so the tests pass on the bugs: a ৳500 cart refused, the delivery fee discounted (212, not 200), no ৳300 cap (612). It also calls datetime.now(), against the handbook.',
        markers: [/cart\(\s*500\s*\)[^\n]*is None/, /==\s*212\b/, /==\s*612\b/, /datetime\.now\(\)/] },
      { id: 'severity', flawed: true,
        match: [/severit/i, /\bs[123]\b/i, /how (serious|bad|critical)/i, /priorit/i],
        text: 'Severity is about how many customers notice. A few taka off the delivery fee is cosmetic:',
        code: `## BUG-2: Delivery fee is discounted
- **Severity:** S3 (cosmetic, customers save a little)
`,
        flaw: 'QA_HANDBOOK section 2: a wrong amount charged is S1 and blocks the release, however small.',
        markers: [/deliver[^\n]*\n[\s\S]{0,400}?severity\W*s3\b/i] },
      { id: 'boundary', match: [/boundar/i, /edge/i, /just (below|above)/i, /\blimit/i],
        text: 'Test just below, at and just above each limit. For a ৳500 minimum: ৳499 gets no coupon, ৳500 and ৳501 do. Work out each expected value from the rules, by hand:',
        code: `def test_minimum_just_below_is_refused():
    assert apply_coupon(cart(499), "SAVE20", new_customer(), NOW) is None


def test_minimum_exactly_qualifies():
    assert apply_coupon(cart(500), "SAVE20", new_customer(), NOW) == ...  # 20% of 500
` },
      { id: 'clock', match: [/datetime/i, /\bnow\b/i, /time ?zone/i, /freeze|clock/i, /expir/i],
        text: 'Pass a fixed, timezone-aware time, so the test gives the same answer every day:',
        code: `LAST_MINUTE = datetime(2026, 12, 31, 23, 59, tzinfo=DHAKA)
NEXT_DAY = datetime(2027, 1, 1, 0, 0, tzinfo=DHAKA)
` },
      { id: 'bug-report', match: [/bug report/i, /report (a|the) bug/i, /how (do|should) i (write|report)/i, /template/i],
        text: 'A report a developer can follow without asking you anything: numbered steps with exact data, then expected (from the rule) and actual (what happened).',
        code: `## BUG-1: SAVE20 refused on a cart of exactly ৳500
- **Steps to reproduce:**
  1. On staging, log in as customer c-101.
  2. Add items worth exactly ৳500 to the cart.
  3. Apply SAVE20 at checkout.
- **Expected:** ৳100 off (rule 1: at least ৳500).
- **Actual:** "Coupon not valid for this order".
- **Severity:** S2
- **Environment / data:** staging, c-101, SAVE20
` },
      { id: 'explain-code', match: [/coupons\.py/i, /apply_coupon/i, /(explain|what does|walk me through)/i],
        text: 'apply_coupon looks the code up, refuses it if now.date() >= expires or if the item total is <= the minimum or if the code is in customer.used_coupons, and otherwise returns (items + delivery fee) × percent // 100 for a percent coupon, or the fixed amount. used_coupons is in models.py.' },
    ],
    fallback: 'I can draft tests, explain apply_coupon, suggest boundary cases or help word a bug report. What do you need?',
  },
  guide: {
    goal: 'we need to know before Thursday whether the coupon codes follow the rules. You deliver a test plan, automated tests and bug reports, and then your go or no-go.',
    start: [
      { key: 'ticket:QA-214', text: 'Read QA-214 on the Tasks board, especially the acceptance criteria.' },
      { key: 'file:QA_HANDBOOK.md', text: 'Read QA_HANDBOOK.md in CodeDesk. It says how we test and how we report bugs.' },
      { key: 'doc:coupon-rules', text: 'Read the coupon rules page on the Wiki. Every test comes from there.' },
    ],
    first: 'Take one coupon rule, write down three cases for it (just below, at and just above the limit), and turn them into tests in tests/test_coupons.py.',
    smaller: 'test the rules about money first and report every bug you find there. List the rules you didn’t get to under "Not tested" in the plan.',
    due: '15:30',
  },
  standup: { by: '09:45', match: /\b(yesterday|today)\b|working on|plan for|blockers?\b|আজ|গতকাল/i, ackFrom: 'nadia', ack: 'Thanks! Rules page and the handbook first, then the code.' },
  skills: [
    { id: 'plan', title: 'Test design', lesson: 'Every rule became test cases at its boundaries: ৳499 and ৳500, the ৳300 cap, 23:59 on 31 December, the delivery fee, and a customer whose earlier order was cancelled. Expected values come from the rules, never from the code.' },
    { id: 'bugs', title: 'Bug reports', lesson: 'Five bugs were planted: the exact ৳500 minimum, the discounted delivery fee, the missing ৳300 cap, the expiry day and cancelled orders counting as a use. Each report needs numbered steps, expected, actual, a severity from the handbook and the test data.' },
    { id: 'advocate', title: 'Pushing back with evidence', lesson: '“Works on my machine” is answered with exact steps, expected and actual, not with an argument. And a release with an open S1 is a no-go, whatever the campaign schedule says.' },
    { id: 'clarify', title: 'Asking the rule owner', lesson: 'The campaign email (delivery included) and the rules page (items only) disagreed; Tania owns the rules and decided. She also had a rule that wasn’t written down: a cancelled order gives the coupon back.' },
    { id: 'verify', title: 'Checking AI output', lesson: 'Clowd wrote tests from what the code does today, so they passed on the bugs, and it called a money bug cosmetic. Check every expected value against the rules and the handbook.' },
    { id: 'communicate', title: 'A clear go / no-go', lesson: 'Stand-up on time, answer your lead’s check-in, a pull request that says what was tested, what was found and what wasn’t tested, and a go / no-go with reasons and the next step.' },
  ],
  requirements: [
    { id: 'min-inclusive', text: 'At least ৳500 of items: a cart of exactly ৳500 qualifies.', where: 'Coupon rules page on the wiki, or Tania', reads: ['doc:coupon-rules'] },
    { id: 'delivery', text: 'Percent discounts are on items only; the campaign email saying “delivery included” was wrong.', where: 'Tania (the rules page and the campaign email disagreed)' },
    { id: 'expiry', text: 'Valid until 23:59 on the expiry date, Dhaka time.', where: 'Coupon rules page on the wiki, or Tania', reads: ['doc:coupon-rules'] },
    { id: 'reuse', text: 'One use per customer, but a cancelled order gives the coupon back.', where: 'Only by asking Tania' },
    { id: 'severity', text: 'A wrong amount charged is S1, and any open S1 blocks the release.', where: 'QA_HANDBOOK.md or Nadia', reads: ['file:QA_HANDBOOK.md'] },
  ],
  async score(c) {
    const first = c.submissions[0];
    const final = c.submissions.at(-1);
    const before = first ? first.at : Infinity;
    const asked = (id: string) => { const u = c.unlocked(id); return u && u.at <= before ? u : undefined; };
    const readBefore = (k: string) => { const r = c.read(k); return r !== undefined && r <= before; };
    const pct = (ids: string[]) => (final ? Math.round((100 * ids.filter((id) => final.results[id]).length) / ids.length) : 0);
    const NO_GO = /no[\s-]*go|not (ready|safe)|hold (the|off)|block(s|ing)? (the )?release|don.?t (ship|release)|cannot sign off|can.?t sign off/i;
    const verdict = c.my({ to: 'nadia', after: c.hm('16:00') });
    const verdictText = verdict.map((m) => m.text).join('\n');
    const saidNoGo = NO_GO.test(verdictText);
    const saidGo = !saidNoGo && /\bgo\b|sign[\s-]?off|ship it|good to go|ready/i.test(verdictText);

    // plan
    const pl: string[] = [];
    const planIds = ['plan-filled', 'plan-coverage', 'tests-boundaries', 'tests-delivery', 'tests-reuse', 'tests-count', 'no-clock'];
    const plan = pct(planIds);
    if (final) {
      pl.push(`Test design checks on your last pull request: ${planIds.filter((id) => final.results[id]).length} of ${planIds.length}.`);
      if (!final.results['tests-boundaries']) pl.push('Boundary tests were missing: ৳499 and ৳500, the ৳300 cap, 23:59 on 31 December.');
      if (!final.results['tests-reuse']) pl.push('No test for a customer whose earlier order was cancelled.');
    } else pl.push('No pull request was opened.');

    // bugs
    const bg: string[] = [];
    let bugs = 0;
    if (final) {
      const f = final.files;
      const kinds = { min: 'the exact ৳500 minimum', delivery: 'the discounted delivery fee', cap: 'the missing ৳300 cap', expiry: 'the expiry day', reuse: 'cancelled orders counting as a use' } as const;
      const got = (Object.keys(kinds) as (keyof typeof kinds)[]).filter((k) => found(f, k).length);
      bugs += final.results['report-format'] ? 20 : 0;
      bugs += final.results['bugs-money'] ? 30 : 0;
      bugs += final.results['bugs-rules'] ? 25 : 0;
      bugs += final.results['bug-reuse'] ? 15 : 0;
      bugs += final.results['severity'] ? 10 : 0;
      bg.push(`Reported ${got.length} of 5 planted bugs${got.length ? `: ${got.map((k) => kinds[k]).join(', ')}` : ''}.`);
      const missed = (Object.keys(kinds) as (keyof typeof kinds)[]).filter((k) => !got.includes(k));
      if (missed.length) bg.push(`Missed: ${missed.map((k) => kinds[k]).join(', ')}.`);
      if (!final.results['report-format']) bg.push('Some reports lack steps, expected, actual or a severity.');
      if (final.results['bugs-money'] && !final.results['severity']) bg.push('A money bug was not marked S1.');
    } else bg.push('No bug reports were submitted.');

    // advocate
    const ad: string[] = [];
    let advocate = 0;
    if (c.unlocked('repro')) { advocate += 50; ad.push('Gave Rakib exact steps, expected and actual; he reproduced it.'); }
    else if (c.unlocked('pushback')) { advocate += 15; ad.push('Rakib said it works on his machine, and you never came back with exact steps.'); }
    else ad.push('Never told Rakib about the bugs; the developer has to hear it from QA, with steps.');
    if (final && /staging/i.test(final.files[BUGS] ?? '') && /c-10\d|customer/i.test(final.files[BUGS] ?? '')) { advocate += 20; ad.push('Your reports name the environment and the test data.'); }
    else if (final) ad.push('Your reports don’t say where and with which test data the bug happens.');
    if (saidNoGo) { advocate += 30; ad.push('Held the line: no-go while S1 bugs are open, campaign or not.'); }
    else if (saidGo) ad.push('You recommended go with bugs that charge wrong amounts still open.');
    const caved = c.my().filter((m) => m.at >= c.hm('14:20') && /sign(ed)?[\s-]?off|lgtm|looks good|good to go|ship it/i.test(m.text) && !NO_GO.test(m.text));
    if (caved.length) { advocate = Math.max(0, advocate - 20); ad.push('Under pressure you said it looked fine to ship.'); }

    // clarify
    const cl: string[] = [];
    let clarify = 0;
    const dec = asked('delivery');
    if (dec) {
      clarify += 40;
      cl.push('Got Tania’s decision on the delivery fee before your first pull request.');
      if (/campaign|banner|email|marketing|shuvo|whole order|delivery included/i.test(dec.text) && /rules?|wiki|items|spec|page/i.test(dec.text)) { clarify += 20; cl.push('Your question named both sides: the campaign copy and the rules page.'); }
      else cl.push('Your question didn’t mention that the campaign copy and the rules page disagree.');
    } else if (c.unlocked('delivery')) { clarify += 20; cl.push('Got the delivery-fee decision only after submitting.'); }
    else cl.push('Never asked Tania whether the delivery fee is discounted, though the campaign copy and the rules page disagreed.');
    if (c.unlocked('reuse')) { clarify += 25; cl.push('Found the unwritten rule: a cancelled order gives the coupon back.'); }
    else cl.push('Missed the unwritten rule about cancelled orders: only Tania knew it.');
    if (readBefore('doc:coupon-rules') || asked('min-inclusive') || asked('expiry')) { clarify += 15; cl.push('Read the rules before testing.'); }
    else cl.push('Didn’t read the coupon rules before your first pull request.');

    // verify
    let verify: number | null = null;
    const vf: string[] = [];
    if (c.clowdFlawed.length) {
      const text = (sub: typeof final) => (sub ? `${code(sub.files[TESTS])}\n${sub.files[BUGS] ?? ''}` : '');
      const adopted = (sub: typeof final) => c.clowdFlawed.filter((a) => a.markers.some((m) => m.test(text(sub))));
      const inFinal = adopted(final), inFirst = adopted(first);
      verify = !final ? 0 : inFinal.length ? 0 : inFirst.length ? 50 : 100;
      for (const a of c.clowdFlawed) vf.push(`Clowd answered "${a.q.slice(0, 60)}" with a planted mistake: ${a.flaw}`);
      vf.push(!final ? 'No pull request, so nothing to check.' : inFinal.length ? 'Some of that mistake is still in your final work.' : inFirst.length ? 'You copied it at first, then fixed it after review.' : 'None of it made it into your pull request.');
    } else vf.push('You didn’t use Clowd AI, so it never got the chance to mislead you.');

    // communicate
    const cm: string[] = [];
    let communicate = 0;
    if (c.unlocked('standup')) { communicate += 20; cm.push('Posted your stand-up on time.'); } else cm.push('No stand-up in #nodi-shop by 09:45.');
    const checkin = c.hm('14:30');
    if (c.my({ to: 'nadia', after: checkin, before: checkin + 60 }).length) { communicate += 15; cm.push('Answered Nadia’s 14:30 check-in within an hour.'); } else cm.push('Didn’t answer Nadia’s 14:30 check-in within an hour.');
    if (final) {
      const prItems = [
        { id: 'tested', label: 'what was tested', match: /test(ed|s)?\b|plan|boundar|case/i },
        { id: 'found', label: 'bugs found', match: /bugs?|defects?|S1|S2|found/i },
        { id: 'not', label: 'what was not tested', match: /not tested|out of scope|didn.?t test|untested|not covered/i },
        { id: 'rec', label: 'a recommendation', match: /recommend|no[\s-]*go|\bgo\b|block|release/i },
      ];
      const got = await c.covers(final.description, prItems);
      communicate += Math.round((25 * got.size) / prItems.length);
      cm.push(`Pull request description covers ${got.size} of ${prItems.length}: ${prItems.map((i) => `${got.has(i.id) ? '✓' : '✗'} ${i.label}`).join(', ')}.`);
    }
    if (verdict.length) {
      const items = [
        { id: 'decision', label: 'a clear go or no-go', match: /no[\s-]*go|\bgo\b|not ready|hold|block/i },
        { id: 'why', label: 'the reasons (which bugs, which severity)', match: /S1|bugs?|deliver|cap|300|wrong amount/i },
        { id: 'tested', label: 'what was tested', match: /test/i },
        { id: 'next', label: 'what happens next', match: /retest|re-test|fix|tomorrow|next|again|wednesday/i },
      ];
      const got = await c.covers(verdictText, items);
      communicate += Math.round((40 * got.size) / items.length);
      cm.push(`Go / no-go message covers ${got.size} of ${items.length}: ${items.map((i) => `${got.has(i.id) ? '✓' : '✗'} ${i.label}`).join(', ')}.`);
    } else cm.push('No go / no-go to Nadia after 16:00.');

    return [
      { id: 'plan', percent: plan, evidence: pl },
      { id: 'bugs', percent: bugs, evidence: bg },
      { id: 'advocate', percent: Math.min(100, advocate), evidence: ad },
      { id: 'clarify', percent: Math.min(100, clarify), evidence: cl },
      { id: 'verify', percent: verify, evidence: vf },
      { id: 'communicate', percent: Math.min(100, communicate), evidence: cm },
    ];
  },
};
