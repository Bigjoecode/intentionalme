'use strict';
// Content and brand settings. Edit this file to change palettes, suggestions or verses.

// key: [name, accent, soft background, second background, progress colour, second chart colour]
// The last two are optional: progress follows the accent unless set.
const THEMES = {
  brand: ['Intentional ME', '#d9b25f', '#fbf8f1', '#e1eeee', '#17696f', '#d9b25f'],
  blush: ['Gold and blush', '#f4c430', '#fffaed', '#f9e8e9'],
  sage: ['Sage', '#a9c99f', '#f6f9f3', '#e6efe1'],
  lavender: ['Lavender', '#c7b3e6', '#faf8fd', '#eee7f8'],
  ocean: ['Ocean', '#8fc6ea', '#f5fafe', '#e2f0fa'],
  terracotta: ['Terracotta', '#ebaa80', '#fff8f2', '#f9e5d8'],
  rose: ['Rose', '#f0a6b5', '#fff7f8', '#fbe6ea'],
};

// Paste the Calendly or Cal.com link here. The booking page stays hidden until it is set.
const BOOKING = { coach: 'Coach Vivian', url: '' };

const AREAS = ['Faith', 'Family', 'Health', 'Career', 'Business', 'Money', 'Learning', 'Relationships', 'Personal growth', 'Ministry', 'Home', 'Fun'];
const HABITS = ['Prayer and Bible time', 'Exercise', 'Drink enough water', 'Read for 20 minutes', 'Phone-free first hour', 'Work on my biggest goal', 'Gratitude journal', 'Plan tomorrow', 'Family time', 'Asleep by 10:30 pm'];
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
];
