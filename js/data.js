'use strict';
// Content and brand settings. Edit this file to change palettes, words, thoughts, verses or suggestions.

const EDITION = 2027;

// key: [name, accent, second colour, text colour on the accent]
// [name, accent, second, text on accent, light-mode page colour, soft tint]. The last two are for the soft palettes,
// which come from the first version of the app.
const THEMES = {
  layers: ['Cinematic', '#ffa582', '#5e80f0', '#141414'],
  brand: ['Intentional ME', '#d9b25f', '#1f8a8a', '#141414'],
  violet: ['Violet', '#9b84ff', '#ff7ab6', '#141414'],
  blush: ['Gold and blush', '#f4c430', '#f2a7b5', '#141414', '#fffaed', '#f9e8e9'],
  sage: ['Sage', '#a9c99f', '#e3c98a', '#141414', '#f6f9f3', '#e6efe1'],
  lavender: ['Lavender', '#c7b3e6', '#f2a7c3', '#141414', '#faf8fd', '#eee7f8'],
  ocean: ['Ocean', '#8fc6ea', '#8fe0cf', '#141414', '#f5fafe', '#e2f0fa'],
  terracotta: ['Terracotta', '#ebaa80', '#f4c27a', '#141414', '#fff8f2', '#f9e5d8'],
  rose: ['Rose', '#f0a6b5', '#c7b3e6', '#141414', '#fff7f8', '#fbe6ea'],
};

// Paste the Calendly or Cal.com link here. The booking page stays hidden until it is set.
const BOOKING = { coach: 'Coach Vivian', url: '' };

// Access: people pay on Selar or Nestuge and get a one-time code by email (see README, "Selling access codes").
// The same kind of code renews the planner each later year. A button only shows once its link is set.
const RENEW = { price: '₦5,000', selar: 'https://selar.com/intentionalmeapp', nestuge: '', graceDays: 7, help: 'hello.intentionalme@gmail.com' };

const AREAS = ['Personal', 'Spiritual', 'Family', 'Health', 'Career', 'Financial', 'Business', 'Learning', 'Relationships', 'Ministry', 'Home', 'Fun'];
const HABITS = ['Prayer and Bible time', 'Exercise', 'Drink enough water', 'Read for 20 minutes', 'Phone-free first hour', 'Work on my biggest goal', 'Gratitude journal', 'Plan tomorrow', 'Family time', 'Asleep by 10:30 pm'];
const SELFCARE = ['8 glasses of water', '7+ hours of sleep', '30 minutes of movement', 'A real lunch break', 'Time outside', 'No screens before bed'];
const RHYTHM = [
  ['06:00', 'Quiet time and movement'],
  ['09:00', 'Deep work on what matters most'],
  ['12:00', 'Messages, calls and meetings'],
  ['13:00', 'Lunch, away from the desk'],
  ['14:00', 'Second focus block'],
  ['17:00', 'Time with my people'],
  ['21:00', 'Close the day and plan tomorrow'],
];

const SAVING = 'Savings and investment', GIVING = 'Giving';
const CAT_IN = ['Salary', 'Business income', 'Side income', 'Gift', 'Other income'];
const CAT_OUT = [GIVING, 'Housing', 'Food', 'Transport', 'Children and school', 'Bills and utilities', 'Health', 'Business costs', SAVING, 'Family support', 'Clothing', 'Fun', 'Other'];
const SEASONS = ['Foundation', 'Momentum', 'Expansion', 'Harvest'];
const TOP_CURRENCIES = ['NGN', 'USD', 'GBP', 'EUR', 'CAD', 'AUD', 'GHS', 'KES', 'ZAR', 'INR', 'AED'];

const REMINDER = 'Don’t confuse being busy with being productive. Make your actions count.';

// King James Version
const VERSES = [
  ['Commit thy works unto the LORD, and thy thoughts shall be established.', 'Proverbs 16:3'],
  ['So teach us to number our days, that we may apply our hearts unto wisdom.', 'Psalm 90:12'],
  ['I can do all things through Christ which strengtheneth me.', 'Philippians 4:13'],
  ['The LORD is my shepherd; I shall not want.', 'Psalm 23:1'],
  ['Thy word is a lamp unto my feet, and a light unto my path.', 'Psalm 119:105'],
  ['In all thy ways acknowledge him, and he shall direct thy paths.', 'Proverbs 3:6'],
  ['Be still, and know that I am God.', 'Psalm 46:10'],
  ['Let all things be done decently and in order.', '1 Corinthians 14:40'],
  ['This is the day which the LORD hath made; we will rejoice and be glad in it.', 'Psalm 118:24'],
  ['Rejoice evermore. Pray without ceasing.', '1 Thessalonians 5:16-17'],
  ['For we walk by faith, not by sight.', '2 Corinthians 5:7'],
  ['Trust in the LORD with all thine heart; and lean not unto thine own understanding.', 'Proverbs 3:5'],
  ['Let all your things be done with charity.', '1 Corinthians 16:14'],
  ['Casting all your care upon him; for he careth for you.', '1 Peter 5:7'],
  ['Write the vision, and make it plain upon tables, that he may run that readeth it.', 'Habakkuk 2:2'],
  ['Keep thy heart with all diligence; for out of it are the issues of life.', 'Proverbs 4:23'],
  ['Whatsoever ye do, do it heartily, as to the Lord, and not unto men.', 'Colossians 3:23'],
  ['See then that ye walk circumspectly, not as fools, but as wise, redeeming the time.', 'Ephesians 5:15-16'],
];

// Bible reading plans: [name, list of [book, chapters]]. Day n of the plan reads the nth chapter in order.
const PLANS = {
  proverbs: ['A Proverb a day', [['Proverbs', 31]], 'Reads the chapter of Proverbs that matches the day of the month.'],
  gospels: ['The Gospels in 89 days', [['Matthew', 28], ['Mark', 16], ['Luke', 24], ['John', 21]], 'One chapter a day, from Matthew to John.'],
  psalms: ['Psalms and Proverbs', [['Psalms', 150], ['Proverbs', 31]], 'One chapter a day, through the books of wisdom.'],
  nt: ['The New Testament in a year', [['Matthew', 28], ['Mark', 16], ['Luke', 24], ['John', 21], ['Acts', 28], ['Romans', 16], ['1 Corinthians', 16], ['2 Corinthians', 13], ['Galatians', 6], ['Ephesians', 6], ['Philippians', 4], ['Colossians', 4], ['1 Thessalonians', 5], ['2 Thessalonians', 3], ['1 Timothy', 6], ['2 Timothy', 4], ['Titus', 3], ['Philemon', 1], ['Hebrews', 13], ['James', 5], ['1 Peter', 5], ['2 Peter', 3], ['1 John', 5], ['2 John', 1], ['3 John', 1], ['Jude', 1], ['Revelation', 22]], 'About one chapter a day, all year.'],
};

// Word of the day: [word, pronunciation, part of speech, meaning, example, how to use it]
const WORDS = [
  ['Intentional', 'in-TEN-shuh-nul', 'adjective', 'Done on purpose, with a clear aim in mind.', 'She was intentional about how she spent her first hour each morning.', 'Use it for choices made deliberately rather than by habit or chance.'],
  ['Resilient', 'ri-ZIL-yuhnt', 'adjective', 'Able to recover quickly from difficulty.', 'Their resilient team bounced back after losing the contract.', 'Describe people, plans or systems that bend without breaking.'],
  ['Diligent', 'DIL-i-juhnt', 'adjective', 'Showing steady, careful effort in your work or duties.', 'A diligent student reviews her notes the same day.', 'Praise consistent, careful effort, not just talent.'],
  ['Equanimity', 'ee-kwuh-NIM-i-tee', 'noun', 'Calmness and composure, especially under pressure.', 'He received the news with remarkable equanimity.', 'Use it for a settled mind in a stressful moment.'],
  ['Tenacity', 'tuh-NAS-i-tee', 'noun', 'The quality of holding on firmly and not giving up.', 'It took tenacity to finish the degree while working full time.', 'Pair it with long, hard goals: “the tenacity to…”.'],
  ['Prudent', 'PROO-duhnt', 'adjective', 'Acting with care and thought for the future.', 'Building a safety net before buying a car was a prudent choice.', 'Often used about money, time and risk.'],
  ['Gratitude', 'GRAT-i-tood', 'noun', 'The feeling of being thankful and showing it.', 'She ended each day by writing three lines of gratitude.', 'Use it for thankfulness you feel and express.'],
  ['Integrity', 'in-TEG-ri-tee', 'noun', 'Being honest and having strong moral principles; being whole.', 'His integrity meant his word was as good as a contract.', 'Describe someone whose actions match their values.'],
  ['Discernment', 'dih-SURN-muhnt', 'noun', 'The ability to judge well and see what is truly going on.', 'Choosing a business partner calls for discernment.', 'Use it for wise judgement, especially about people and choices.'],
  ['Steadfast', 'STED-fast', 'adjective', 'Firm, loyal and unwavering.', 'She remained steadfast in her commitment to her family.', 'Describe faithfulness that holds over time.'],
  ['Cultivate', 'KUL-tuh-vayt', 'verb', 'To develop or improve something through steady effort.', 'He is cultivating the habit of reading before bed.', 'Use it for growing skills, habits and relationships.'],
  ['Clarity', 'KLAR-i-tee', 'noun', 'The quality of being clear and easy to understand.', 'Writing her goals down brought real clarity.', 'Use it when confusion gives way to a clear picture.'],
  ['Momentum', 'moh-MEN-tuhm', 'noun', 'The force that keeps something moving once it has started.', 'Three small wins in a row gave the project momentum.', 'Talk about progress that builds on itself.'],
  ['Magnanimous', 'mag-NAN-uh-muhs', 'adjective', 'Generous and forgiving, especially toward a rival.', 'She was magnanimous in victory and thanked every competitor.', 'Use it for big-hearted behaviour, not just generosity with money.'],
  ['Fortitude', 'FOR-ti-tood', 'noun', 'Courage in pain or difficulty over a long time.', 'Nursing her mother through illness took great fortitude.', 'Use it for quiet, enduring strength.'],
  ['Deliberate', 'dih-LIB-er-it', 'adjective', 'Done consciously and on purpose; careful and unhurried.', 'Every line of the budget was a deliberate decision.', 'As a verb (dih-LIB-uh-rayt) it means to think carefully.'],
  ['Serene', 'suh-REEN', 'adjective', 'Calm, peaceful and untroubled.', 'The garden was serene in the early morning.', 'Describe places, faces and moods of deep calm.'],
  ['Audacious', 'aw-DAY-shuhs', 'adjective', 'Willing to take bold risks.', 'Launching in three countries at once was an audacious plan.', 'Use it for daring ideas, positively or as a warning.'],
  ['Benevolent', 'buh-NEV-uh-luhnt', 'adjective', 'Kind, well-meaning and generous.', 'A benevolent neighbour paid for the children’s books.', 'Describe people or acts driven by goodwill.'],
  ['Meticulous', 'muh-TIK-yuh-luhs', 'adjective', 'Showing great attention to detail.', 'His meticulous notes saved the team hours.', 'Praise careful, precise work.'],
  ['Persevere', 'pur-suh-VEER', 'verb', 'To keep going despite difficulty or delay.', 'They persevered through three failed launches before succeeding.', 'Use it for continuing when it would be easier to stop.'],
  ['Candid', 'KAN-did', 'adjective', 'Truthful and straightforward; frank.', 'I appreciated her candid feedback on my plan.', 'Use it for honest speech that is kind but direct.'],
  ['Ebullient', 'ih-BUL-yuhnt', 'adjective', 'Cheerful and full of energy.', 'The ebullient host made everyone feel welcome.', 'Describe bubbly, enthusiastic people or moods.'],
  ['Pragmatic', 'prag-MAT-ik', 'adjective', 'Dealing with things sensibly and realistically.', 'A pragmatic plan has a first step you can take today.', 'Contrast it with idealistic or theoretical.'],
  ['Humility', 'hyoo-MIL-i-tee', 'noun', 'A modest view of your own importance.', 'Real leaders show humility and give credit away.', 'Use it for strength without arrogance.'],
  ['Eloquent', 'EL-uh-kwuhnt', 'adjective', 'Fluent and persuasive in speaking or writing.', 'Her eloquent speech moved the whole room.', 'Describe speech or writing that is clear and moving.'],
  ['Wholehearted', 'hohl-HAHR-tid', 'adjective', 'Showing complete sincerity and commitment.', 'He gave the new role his wholehearted effort.', 'Use it for full, undivided commitment.'],
  ['Replenish', 'rih-PLEN-ish', 'verb', 'To fill something up again.', 'A quiet Sunday helps me replenish my energy.', 'Use it for restoring energy, supplies or savings.'],
  ['Foresight', 'FOR-syte', 'noun', 'The ability to predict and plan for the future.', 'Thanks to her foresight, the family had savings when prices rose.', 'Praise planning ahead.'],
  ['Unwavering', 'un-WAY-ver-ing', 'adjective', 'Steady and resolute; not changing.', 'Her unwavering faith carried her through.', 'Use it with faith, support, focus and commitment.'],
  ['Catalyst', 'KAT-uh-list', 'noun', 'Something that causes or speeds up a change.', 'That book was the catalyst for my career change.', 'Use it for a trigger of important change.'],
  ['Composure', 'kuhm-POH-zher', 'noun', 'The state of being calm and in control.', 'He kept his composure during the difficult meeting.', 'Use it with keep, lose or regain.'],
  ['Exemplary', 'ig-ZEM-pluh-ree', 'adjective', 'So good it serves as an example to others.', 'Her exemplary service earned her the award.', 'Praise conduct worth copying.'],
  ['Flourish', 'FLUR-ish', 'verb', 'To grow or develop in a healthy, vigorous way.', 'Children flourish when they feel safe and seen.', 'Use it for people, businesses and gardens that thrive.'],
  ['Introspection', 'in-truh-SPEK-shuhn', 'noun', 'Looking inward at your own thoughts and feelings.', 'Monthly reviews are a habit of healthy introspection.', 'Use it for honest self-examination.'],
  ['Aspire', 'uh-SPYRE', 'verb', 'To direct your hopes and efforts toward achieving something.', 'She aspires to open her own clinic.', 'Use it with “to”: aspire to lead, aspire to serve.'],
  ['Consistent', 'kuhn-SIS-tuhnt', 'adjective', 'Acting the same way over time.', 'Consistent effort beats occasional intensity.', 'Praise reliability and steady habits.'],
  ['Purposeful', 'PUR-puhs-fuhl', 'adjective', 'Having or showing determination and a clear aim.', 'He walked into the interview with purposeful calm.', 'Use it for actions or lives with clear direction.'],
  ['Restraint', 'rih-STRAYNT', 'noun', 'Holding back from doing or saying something.', 'It took restraint not to reply to the angry message.', 'Use it for wise self-control.'],
  ['Kindred', 'KIN-drid', 'adjective', 'Similar in kind; closely related.', 'We were kindred spirits from the first conversation.', 'Most often in “kindred spirit”.'],
];

// Thought for the day
const THOUGHTS = [
  'Small steps taken daily become the big leaps people call overnight success.',
  'You don’t need more time. You need fewer things competing for it.',
  'Discipline is choosing what you want most over what you want now.',
  'A goal without a plan is only a wish. Give it a date and a first step.',
  'Rest is not a reward for finishing. It is part of how you finish well.',
  'What you do every day matters more than what you do once in a while.',
  'Be the kind of person your future self will thank.',
  'Clarity comes from action, not from thought alone.',
  'You can’t pour from an empty cup. Take care of yourself first.',
  'Say no to the good so you can say yes to the best.',
  'Progress, not perfection. Done is better than perfect.',
  'The people you spend time with shape the person you become.',
  'Gratitude turns what you have into enough.',
  'Your habits are casting votes for who you are becoming.',
  'Start where you are. Use what you have. Do what you can.',
  'If it matters, schedule it. If it’s scheduled, protect it.',
  'Every “yes” is a “no” to something else. Choose carefully.',
  'Growth begins at the end of your comfort zone.',
  'Your attention is your most valuable possession. Spend it wisely.',
  'Comparison steals joy. Run your own race.',
  'Plan your week before your week plans you.',
  'The best time to start was yesterday. The next best time is now.',
  'A cluttered space often hides a cluttered mind. Clear one, and the other follows.',
  'Learn something new each day, and in a year you will be someone new.',
  'Celebrate small wins. They are proof you are moving.',
  'Feelings follow actions. Start, and the motivation will come.',
  'Boundaries are not walls. They are the gates you choose to open.',
  'Live by priorities, not by pressure.',
  'Forgive quickly. Carrying grudges slows the journey.',
  'Be patient with yourself. Seeds don’t become trees overnight.',
  'Your future is created by what you do today, not tomorrow.',
  'Faith does not remove the work. It gives the work its meaning.',
];

// Starter affirmations for the Daily Affirmations page
const AFFIRMATIONS = [
  'I am becoming the best version of me, one intentional day at a time.',
  'I am fearfully and wonderfully made.',
  'I choose progress over perfection.',
  'My time is valuable, and I spend it on what matters.',
  'I am disciplined, focused and faithful in small things.',
  'I am grateful for today and expectant for tomorrow.',
  'I am a good steward of my money, my health and my gifts.',
  'I keep my word to myself.',
  'I release what I cannot control and act on what I can.',
  'I am loved, I am led and I am not alone.',
  'I attract good people and healthy relationships.',
  'Every day I grow in wisdom and understanding.',
];
