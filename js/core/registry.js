// Catalogue des widgets disponibles. Pour en ajouter un : créer le module et l'ajouter ici.

import calendar from "../widgets/calendar.js";
import clock from "../widgets/clock.js";
import converter from "../widgets/converter.js";
import countdown from "../widgets/countdown.js";
import cryptoWidget from "../widgets/crypto.js";
import github from "../widgets/github.js";
import habits from "../widgets/habits.js";
import hackernews from "../widgets/hackernews.js";
import hero from "../widgets/hero.js";
import links from "../widgets/links.js";
import notes from "../widgets/notes.js";
import pomodoro from "../widgets/pomodoro.js";
import quote from "../widgets/quote.js";
import todo from "../widgets/todo.js";
import weather from "../widgets/weather.js";

export const widgetList = [
  hero, clock, weather, todo, pomodoro, notes, links, habits,
  calendar, countdown, quote, github, cryptoWidget, hackernews, converter,
];

export const registry = new Map(widgetList.map((def) => [def.type, def]));
