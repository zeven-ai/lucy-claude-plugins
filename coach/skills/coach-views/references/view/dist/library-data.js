// Lucy's base library: the workouts a coach's Library opens with, until the coach changes it. Few on purpose:
// one session for each job in a training week, each with what it is for, the words the athlete reads, and for
// the coach when it fits and what comes after it. Made by make_library.py from base-library.json; the same
// workouts stand in coach-plan/references/base-library.md, so Lucy names them as the page shows them.
// The shape is the one a Zeven tool would answer with (Workout_Library, read; Save_Workout and Delete_Workout,
// written after the coach's yes):
//
//   folders   [{ id, name }]
//   workouts  [{ id, folder_id, sport: "ride" | "run" | "strength", name, purpose, rider_notes, coach_notes,
//                lang, translations: { <lang>: { name, purpose, rider_notes } },
//                steps      Lucy's own session steps, as Up_Next and Draft_Workout carry them:
//                           { kind, minutes, power_pct_low, power_pct_high, cadence_rpm?, notes? }
//                           or { repeat, work: <step>, rest: <step> }; a run's step carries no power
//                exercises  a strength session's, as Lucy keeps them: { name, sets?, reps?, seconds?, rest_s?, notes?, video? }
//                videos     [{ title, url }]
//                source     { kind: "lucy" | "trainingpeaks" | "zwo", ref?, imported_at? }
//                updated_at, used }]
window.LUCY_LIBRARY_SEED = {
  "version": 3,
  "folders": [
    {
      "id": "f-end",
      "name": "Endurance"
    },
    {
      "id": "f-tmp",
      "name": "Tempo and Sweet Spot"
    },
    {
      "id": "f-thr",
      "name": "Threshold"
    },
    {
      "id": "f-vo2",
      "name": "VO2max and Sprint"
    },
    {
      "id": "f-tst",
      "name": "Race and Tests"
    },
    {
      "id": "f-run",
      "name": "Running"
    },
    {
      "id": "f-gym",
      "name": "Strength"
    }
  ],
  "workouts": [
    {
      "id": "w-recovery",
      "folder_id": "f-end",
      "sport": "ride",
      "name": "Recovery Spin",
      "lang": "en",
      "purpose": "Loose legs for the next hard day.",
      "rider_notes": "Really easy, in a light gear. If the legs still feel heavy after 20 minutes, stop there: the session is done.",
      "coach_notes": "It only works if it stays easy. A rider who can't hold it under 55 % is better served by a day off. Use it the day after a key session or a race, or on a travel day. Nothing to build on: it stays short and easy.",
      "steps": [
        {
          "kind": "recovery",
          "minutes": 45,
          "power_pct_low": 45,
          "power_pct_high": 55,
          "cadence_rpm": 90
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-endurance",
      "folder_id": "f-end",
      "sport": "ride",
      "name": "Endurance Ride",
      "lang": "en",
      "purpose": "The aerobic base, kept easy.",
      "rider_notes": "Hold the endurance band all the way, climbs included: shift early and stay seated. You can talk in full sentences. Eat from the first hour.",
      "coach_notes": "Look at the time above 75 % afterwards: most riders overshoot on the climbs. Heart rate climbing in the second hour at the same watts points to the base, the heat or the fuelling. Use it for the easy days that carry the week's hours, in any block. Next: lengthen it in small steps before adding intensity.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 10,
          "power_pct_low": 50,
          "power_pct_high": 60
        },
        {
          "kind": "steady",
          "minutes": 100,
          "power_pct_low": 60,
          "power_pct_high": 70
        },
        {
          "kind": "cooldown",
          "minutes": 10,
          "power_pct_low": 45,
          "power_pct_high": 55
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-long",
      "folder_id": "f-end",
      "sport": "ride",
      "name": "Long Ride",
      "lang": "en",
      "purpose": "Long and steady, fuelled early.",
      "rider_notes": "Endurance pace all day: the last hour should look like the first. Start eating in the first half hour and keep eating; drink to the weather.",
      "coach_notes": "Compare power and heart rate in the last hour with the first: a wide gap is the durability to build before a long race. Use it on the rider's long day. Next: more time while the last hour still looks like the first; then Long Climb Day.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 15,
          "power_pct_low": 50,
          "power_pct_high": 60
        },
        {
          "kind": "steady",
          "minutes": 210,
          "power_pct_low": 56,
          "power_pct_high": 70
        },
        {
          "kind": "cooldown",
          "minutes": 15,
          "power_pct_low": 45,
          "power_pct_high": 55
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-long-climb",
      "folder_id": "f-end",
      "sport": "ride",
      "name": "Long Climb Day",
      "lang": "en",
      "purpose": "Long, with a climb at tempo.",
      "rider_notes": "An easy first hour, then one long climb at tempo: steady, seated, breathing deep but in control. Ride on at endurance pace afterwards and keep eating all day.",
      "coach_notes": "Race-shaped: the tempo comes after an hour of riding, not fresh. Read how the watts held on the climb, and what the two hours after it cost. Use it once Long Ride goes well, for a goal with long climbs. Next: a longer climb, or a second one late in the ride.",
      "steps": [
        {
          "kind": "steady",
          "minutes": 60,
          "power_pct_low": 58,
          "power_pct_high": 66
        },
        {
          "kind": "interval",
          "minutes": 45,
          "power_pct_low": 76,
          "power_pct_high": 80
        },
        {
          "kind": "steady",
          "minutes": 120,
          "power_pct_low": 62,
          "power_pct_high": 70
        },
        {
          "kind": "cooldown",
          "minutes": 45,
          "power_pct_low": 54,
          "power_pct_high": 62
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-tempo",
      "folder_id": "f-tmp",
      "sport": "ride",
      "name": "Tempo 3×15'",
      "lang": "en",
      "purpose": "Steady pressure, in long blocks.",
      "rider_notes": "Comfortably hard: breathing deep, still in control. Hold the same watts from the first minute to the last, and keep the easy minutes easy.",
      "coach_notes": "Often the first structured work of a season. If the third block needs clearly more heart rate than the first, stay here before moving on. Use it in Base and early Build. Next: 3 × 20', then 2 × 30'; after that, the same time at Sweet Spot.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 20,
          "power_pct_low": 50,
          "power_pct_high": 65
        },
        {
          "repeat": 3,
          "work": {
            "kind": "interval",
            "minutes": 15,
            "power_pct_low": 76,
            "power_pct_high": 85
          },
          "rest": {
            "kind": "recovery",
            "minutes": 5,
            "power_pct_low": 45,
            "power_pct_high": 55
          }
        },
        {
          "kind": "cooldown",
          "minutes": 10,
          "power_pct_low": 45,
          "power_pct_high": 55
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-sweetspot",
      "folder_id": "f-tmp",
      "sport": "ride",
      "name": "Sweet Spot 2×20'",
      "lang": "en",
      "purpose": "Big work, just under threshold.",
      "rider_notes": "Hold 88 to 92 % and never chase the top of the band. Hard enough that you have to concentrate, never so hard that you can't finish the block.",
      "coach_notes": "A lot of work for what it costs, so it suits a short week. A rider who can't hold the second block has an FTP set too high, or came into the day tired. Use it in Build, as a key session. Next: 3 × 20', then 2 × 30'. If 20 minutes is new, start at 3 × 12'.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 20,
          "power_pct_low": 52,
          "power_pct_high": 64
        },
        {
          "repeat": 2,
          "work": {
            "kind": "interval",
            "minutes": 20,
            "power_pct_low": 88,
            "power_pct_high": 92
          },
          "rest": {
            "kind": "recovery",
            "minutes": 5,
            "power_pct_low": 45,
            "power_pct_high": 50
          }
        },
        {
          "kind": "cooldown",
          "minutes": 10,
          "power_pct_low": 45,
          "power_pct_high": 50
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-torque",
      "folder_id": "f-tmp",
      "sport": "ride",
      "name": "Torque 5×5'",
      "lang": "en",
      "purpose": "Force on the pedals, low cadence.",
      "rider_notes": "Seated, big gear, 50 to 60 rpm, upper body still. Push through the whole pedal stroke. Spin the easy minutes at 90 rpm or more. Stop at any knee pain.",
      "coach_notes": "Best on a steady climb or the trainer. Not for a rider with a knee complaint. Watch the cadence in the file, not only the watts: the work is the torque. Use it in Base and early Build. Next: 6 × 5', then 5 × 8'; later, the same cadence at Sweet Spot.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 20,
          "power_pct_low": 50,
          "power_pct_high": 65
        },
        {
          "repeat": 5,
          "work": {
            "kind": "interval",
            "minutes": 5,
            "power_pct_low": 80,
            "power_pct_high": 88,
            "cadence_rpm": 55
          },
          "rest": {
            "kind": "recovery",
            "minutes": 5,
            "power_pct_low": 45,
            "power_pct_high": 55,
            "cadence_rpm": 95
          }
        },
        {
          "kind": "cooldown",
          "minutes": 10,
          "power_pct_low": 45,
          "power_pct_high": 55
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-threshold-8",
      "folder_id": "f-thr",
      "sport": "ride",
      "name": "Threshold 4×8'",
      "lang": "en",
      "purpose": "Threshold in blocks you can hold.",
      "rider_notes": "Right at threshold: hard and steady. The last two minutes of each block take focus. Start each block on the target, not above it.",
      "coach_notes": "The way into threshold work. Even watts across the four blocks matter more than a strong first one. Use it in Build, as a key session, on fresh legs. Next: 5 × 8', then 3 × 12', then Threshold 2×20'.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 25,
          "power_pct_low": 50,
          "power_pct_high": 70
        },
        {
          "repeat": 4,
          "work": {
            "kind": "interval",
            "minutes": 8,
            "power_pct_low": 95,
            "power_pct_high": 100
          },
          "rest": {
            "kind": "recovery",
            "minutes": 4,
            "power_pct_low": 45,
            "power_pct_high": 50
          }
        },
        {
          "kind": "cooldown",
          "minutes": 12,
          "power_pct_low": 45,
          "power_pct_high": 50
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-threshold-20",
      "folder_id": "f-thr",
      "sport": "ride",
      "name": "Threshold 2×20'",
      "lang": "en",
      "purpose": "Two long blocks at threshold.",
      "rider_notes": "Settle in for the first five minutes, then hold. It should feel sustainable, never comfortable. If the second block drops clearly, stop it there.",
      "coach_notes": "For a rider who already holds 3 × 12' well. The watts held here are a plain check of the FTP on file between tests. Use it late in Build and in Peak, as a key session. Next: the same length at the next FTP; or 3 × 15' for more time at threshold.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 25,
          "power_pct_low": 50,
          "power_pct_high": 70
        },
        {
          "repeat": 2,
          "work": {
            "kind": "interval",
            "minutes": 20,
            "power_pct_low": 95,
            "power_pct_high": 100
          },
          "rest": {
            "kind": "recovery",
            "minutes": 10,
            "power_pct_low": 45,
            "power_pct_high": 50
          }
        },
        {
          "kind": "cooldown",
          "minutes": 5,
          "power_pct_low": 45,
          "power_pct_high": 50
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-overunder",
      "folder_id": "f-thr",
      "sport": "ride",
      "name": "Over-Unders 3×9'",
      "lang": "en",
      "purpose": "Recover while still riding hard.",
      "rider_notes": "Each block: 2 minutes just under threshold, 1 minute just over, three times with no break. The unders are your recovery: don't drift below them.",
      "coach_notes": "For racing, where the pace never stays put. A rider who can't come back to the under after the second over is not ready for it: go back to steady threshold. Use it late in Build and in Peak, in place of a steady threshold session. Next: 4 × 9', then 3 × 12' with the same 2 and 1.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 25,
          "power_pct_low": 50,
          "power_pct_high": 70
        },
        {
          "repeat": 3,
          "work": {
            "kind": "interval",
            "minutes": 2,
            "power_pct_low": 90,
            "power_pct_high": 95
          },
          "rest": {
            "kind": "interval",
            "minutes": 1,
            "power_pct_low": 105,
            "power_pct_high": 110
          }
        },
        {
          "kind": "recovery",
          "minutes": 6,
          "power_pct_low": 45,
          "power_pct_high": 50
        },
        {
          "repeat": 3,
          "work": {
            "kind": "interval",
            "minutes": 2,
            "power_pct_low": 90,
            "power_pct_high": 95
          },
          "rest": {
            "kind": "interval",
            "minutes": 1,
            "power_pct_low": 105,
            "power_pct_high": 110
          }
        },
        {
          "kind": "recovery",
          "minutes": 6,
          "power_pct_low": 45,
          "power_pct_high": 50
        },
        {
          "repeat": 3,
          "work": {
            "kind": "interval",
            "minutes": 2,
            "power_pct_low": 90,
            "power_pct_high": 95
          },
          "rest": {
            "kind": "interval",
            "minutes": 1,
            "power_pct_low": 105,
            "power_pct_high": 110
          }
        },
        {
          "kind": "cooldown",
          "minutes": 11,
          "power_pct_low": 45,
          "power_pct_high": 50
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-vo2",
      "folder_id": "f-vo2",
      "sport": "ride",
      "name": "VO2max 5×4'",
      "lang": "en",
      "purpose": "Raise the ceiling above threshold.",
      "rider_notes": "Hard from the start, breathing at the limit by the end of each one. Hold back a little on the first: the fifth should look like it. Easy minutes very easy.",
      "coach_notes": "Read it by the minutes of hard breathing, not the peak watts: a rider who fades by the third started too hard. On a good Critical Power fit, size the watts from W′ instead of % FTP. Use it in Build and Peak, as a key session, on fresh legs. Next: 6 × 4', then 5 × 5'. If this is new, start at 5 × 3'.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 25,
          "power_pct_low": 50,
          "power_pct_high": 70
        },
        {
          "repeat": 5,
          "work": {
            "kind": "interval",
            "minutes": 4,
            "power_pct_low": 106,
            "power_pct_high": 115
          },
          "rest": {
            "kind": "recovery",
            "minutes": 4,
            "power_pct_low": 40,
            "power_pct_high": 50
          }
        },
        {
          "kind": "cooldown",
          "minutes": 10,
          "power_pct_low": 45,
          "power_pct_high": 50
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-3030",
      "folder_id": "f-vo2",
      "sport": "ride",
      "name": "30/30s 3×8",
      "lang": "en",
      "purpose": "The ceiling, in small bites.",
      "rider_notes": "30 seconds hard, 30 seconds easy, eight times; then 5 minutes easy, three sets. The first few feel too easy: the set gets hard on its own.",
      "coach_notes": "A gentler way into VO2max work, and good on the trainer. By the second set, heart rate should stay high through the easy halves. Use it early in Build, before the longer VO2max efforts, or for variety later. Next: 3 × 10, then 3 × 12; or 40 seconds on and 20 off.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 25,
          "power_pct_low": 50,
          "power_pct_high": 70
        },
        {
          "repeat": 8,
          "work": {
            "kind": "interval",
            "minutes": 0.5,
            "power_pct_low": 120,
            "power_pct_high": 130
          },
          "rest": {
            "kind": "recovery",
            "minutes": 0.5,
            "power_pct_low": 45,
            "power_pct_high": 55
          }
        },
        {
          "kind": "recovery",
          "minutes": 5,
          "power_pct_low": 45,
          "power_pct_high": 50
        },
        {
          "repeat": 8,
          "work": {
            "kind": "interval",
            "minutes": 0.5,
            "power_pct_low": 120,
            "power_pct_high": 130
          },
          "rest": {
            "kind": "recovery",
            "minutes": 0.5,
            "power_pct_low": 45,
            "power_pct_high": 55
          }
        },
        {
          "kind": "recovery",
          "minutes": 5,
          "power_pct_low": 45,
          "power_pct_high": 50
        },
        {
          "repeat": 8,
          "work": {
            "kind": "interval",
            "minutes": 0.5,
            "power_pct_low": 120,
            "power_pct_high": 130
          },
          "rest": {
            "kind": "recovery",
            "minutes": 0.5,
            "power_pct_low": 45,
            "power_pct_high": 55
          }
        },
        {
          "kind": "cooldown",
          "minutes": 11,
          "power_pct_low": 45,
          "power_pct_high": 50
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-anaerobic",
      "folder_id": "f-vo2",
      "sport": "ride",
      "name": "Anaerobic 6×1'",
      "lang": "en",
      "purpose": "One hard minute, fully rested.",
      "rider_notes": "Each minute as hard as you can hold for the whole minute, not a sprint that dies. Take all four easy minutes: the quality is in the next effort.",
      "coach_notes": "For attacks, short climbs and criteriums. Stop the session when the watts fall off clearly: after that it is only fatigue. Use it in Peak and before races whose efforts are this short. Next: 8 × 1', then two sets of 5 with a long easy break between.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 25,
          "power_pct_low": 50,
          "power_pct_high": 70
        },
        {
          "repeat": 6,
          "work": {
            "kind": "interval",
            "minutes": 1,
            "power_pct_low": 125,
            "power_pct_high": 150
          },
          "rest": {
            "kind": "recovery",
            "minutes": 4,
            "power_pct_low": 40,
            "power_pct_high": 50
          }
        },
        {
          "kind": "cooldown",
          "minutes": 5,
          "power_pct_low": 45,
          "power_pct_high": 50
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-sprints",
      "folder_id": "f-vo2",
      "sport": "ride",
      "name": "Sprints 6×12\"",
      "lang": "en",
      "purpose": "Speed without the fatigue.",
      "rider_notes": "Each sprint from a slow roll, all out for 12 seconds, out of the saddle then seated. Ride easy for 5 minutes and go again only when you feel fresh.",
      "coach_notes": "It costs little, so it fits almost any week. Look at peak power sprint by sprint: when it drops, the session is over, whatever the count. Use it inside an endurance day, at any time of the season. Next: 8 sprints; or seated starts in a big gear.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 20,
          "power_pct_low": 50,
          "power_pct_high": 65
        },
        {
          "repeat": 6,
          "work": {
            "kind": "interval",
            "minutes": 0.2,
            "power_pct_low": 150,
            "power_pct_high": 200
          },
          "rest": {
            "kind": "recovery",
            "minutes": 4.8,
            "power_pct_low": 45,
            "power_pct_high": 55
          }
        },
        {
          "kind": "steady",
          "minutes": 30,
          "power_pct_low": 60,
          "power_pct_high": 70
        },
        {
          "kind": "cooldown",
          "minutes": 10,
          "power_pct_low": 45,
          "power_pct_high": 55
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-openers",
      "folder_id": "f-tst",
      "sport": "ride",
      "name": "Openers",
      "lang": "en",
      "purpose": "Wake the legs the day before.",
      "rider_notes": "Easy riding with three 1-minute efforts at race pace and two short sprints. You should finish wanting more. If in doubt, do less.",
      "coach_notes": "A rider who feels flat after a rest day can ride it two days out and keep the day before easy. Use it the day before a race or a test. Nothing to build on: it stays short.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 20,
          "power_pct_low": 50,
          "power_pct_high": 65
        },
        {
          "repeat": 3,
          "work": {
            "kind": "interval",
            "minutes": 1,
            "power_pct_low": 100,
            "power_pct_high": 110
          },
          "rest": {
            "kind": "recovery",
            "minutes": 3,
            "power_pct_low": 45,
            "power_pct_high": 55
          }
        },
        {
          "repeat": 2,
          "work": {
            "kind": "interval",
            "minutes": 0.2,
            "power_pct_low": 150,
            "power_pct_high": 200
          },
          "rest": {
            "kind": "recovery",
            "minutes": 4.8,
            "power_pct_low": 45,
            "power_pct_high": 55
          }
        },
        {
          "kind": "cooldown",
          "minutes": 18,
          "power_pct_low": 45,
          "power_pct_high": 55
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-ftp20",
      "folder_id": "f-tst",
      "sport": "ride",
      "name": "FTP Test 20'",
      "lang": "en",
      "purpose": "20' all-out to set the zones.",
      "rider_notes": "After the warm-up and one hard 5-minute effort, ride 20 minutes as hard as you can hold evenly. Start a touch under what you hope for and lift in the last five.",
      "coach_notes": "Fresh, on a steady road, a climb or the trainer, the same place each time. 0.95 × the 20-minute average is an estimate of FTP, not a floor. A fading second half means the start was too hard, and the number reads low. Use it when the FTP on file is old, or the sessions say it has moved. Next: Lucy proposes the new FTP with its date and basis; it changes on your yes, and the targets move with it.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 20,
          "power_pct_low": 50,
          "power_pct_high": 70
        },
        {
          "repeat": 3,
          "work": {
            "kind": "interval",
            "minutes": 1,
            "power_pct_low": 95,
            "power_pct_high": 105,
            "cadence_rpm": 100
          },
          "rest": {
            "kind": "recovery",
            "minutes": 1,
            "power_pct_low": 45,
            "power_pct_high": 55
          }
        },
        {
          "kind": "recovery",
          "minutes": 4,
          "power_pct_low": 45,
          "power_pct_high": 55
        },
        {
          "kind": "interval",
          "minutes": 5,
          "power_pct_low": 105,
          "power_pct_high": 115
        },
        {
          "kind": "recovery",
          "minutes": 10,
          "power_pct_low": 45,
          "power_pct_high": 55
        },
        {
          "kind": "interval",
          "minutes": 20,
          "power_pct_low": 95,
          "power_pct_high": 105
        },
        {
          "kind": "cooldown",
          "minutes": 15,
          "power_pct_low": 45,
          "power_pct_high": 55
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-cp3",
      "folder_id": "f-tst",
      "sport": "ride",
      "name": "CP Test 3'",
      "lang": "en",
      "purpose": "The short half of a CP test.",
      "rider_notes": "One effort, 3 minutes, everything you have, paced so the last 30 seconds are the hardest. Nothing else hard today.",
      "coach_notes": "With CP Test 12' on another fresh day, it gives Lucy a Critical Power and a W′ she can stand on. An effort that wasn't all-out reads CP high and W′ low. Use it when the Critical Power fit is weak, or its newest effort is more than six weeks old. Next: CP Test 12' on another fresh day; then read the fit on the athlete's Form page.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 25,
          "power_pct_low": 50,
          "power_pct_high": 70
        },
        {
          "repeat": 3,
          "work": {
            "kind": "interval",
            "minutes": 1,
            "power_pct_low": 95,
            "power_pct_high": 105
          },
          "rest": {
            "kind": "recovery",
            "minutes": 2,
            "power_pct_low": 45,
            "power_pct_high": 55
          }
        },
        {
          "kind": "recovery",
          "minutes": 5,
          "power_pct_low": 45,
          "power_pct_high": 55
        },
        {
          "kind": "interval",
          "minutes": 3,
          "power_pct_low": 115,
          "power_pct_high": 130
        },
        {
          "kind": "cooldown",
          "minutes": 18,
          "power_pct_low": 45,
          "power_pct_high": 55
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-cp12",
      "folder_id": "f-tst",
      "sport": "ride",
      "name": "CP Test 12'",
      "lang": "en",
      "purpose": "The long half of a CP test.",
      "rider_notes": "One effort, 12 minutes, as hard as you can hold evenly. Start in control: the right pace feels almost easy for the first three minutes.",
      "coach_notes": "The pair of CP Test 3', on a separate fresh day, on a steady climb or the trainer. Together they pin down Critical Power and W′. Use it when the Critical Power fit is weak, or its newest effort is more than six weeks old. Next: read the fit on the athlete's Form page; CP and W′ are saved only when the fit is good.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 20,
          "power_pct_low": 50,
          "power_pct_high": 70
        },
        {
          "repeat": 3,
          "work": {
            "kind": "interval",
            "minutes": 1,
            "power_pct_low": 95,
            "power_pct_high": 105
          },
          "rest": {
            "kind": "recovery",
            "minutes": 2,
            "power_pct_low": 45,
            "power_pct_high": 55
          }
        },
        {
          "kind": "recovery",
          "minutes": 5,
          "power_pct_low": 45,
          "power_pct_high": 55
        },
        {
          "kind": "interval",
          "minutes": 12,
          "power_pct_low": 100,
          "power_pct_high": 110
        },
        {
          "kind": "cooldown",
          "minutes": 14,
          "power_pct_low": 45,
          "power_pct_high": 55
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-run-easy",
      "folder_id": "f-run",
      "sport": "run",
      "name": "Easy Run + Strides",
      "lang": "en",
      "purpose": "Easy running, quick feet.",
      "rider_notes": "Easy enough to talk the whole way. The strides are 30 seconds, fast and relaxed, not sprints, with a slow jog between until the breathing is easy again.",
      "coach_notes": "The everyday run. For a cyclist who adds running, keep it on soft ground and let the legs, not the lungs, set the length. Use it for most running days. Next: more easy minutes in small steps; the strides stay at four.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 10,
          "zone": 1
        },
        {
          "kind": "steady",
          "minutes": 22,
          "zone": 2
        },
        {
          "repeat": 4,
          "work": {
            "kind": "interval",
            "minutes": 0.5,
            "zone": 5
          },
          "rest": {
            "kind": "recovery",
            "minutes": 1.5,
            "zone": 1
          }
        },
        {
          "kind": "cooldown",
          "minutes": 5,
          "zone": 1
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-run-threshold",
      "folder_id": "f-run",
      "sport": "run",
      "name": "Threshold Run 4×6'",
      "lang": "en",
      "purpose": "Comfortably hard, in four blocks.",
      "rider_notes": "Comfortably hard: you could say a short sentence, not hold a conversation. Same pace in all four. Jog the 90 seconds, don't walk.",
      "coach_notes": "Read it by pace against heart rate: the fourth block at the first one's pace, without the heart rate running away. Use it in Build, as the key run. Next: 5 × 6', then 3 × 10', then 2 × 15'.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 15,
          "zone": 2
        },
        {
          "repeat": 4,
          "work": {
            "kind": "interval",
            "minutes": 6,
            "zone": 4
          },
          "rest": {
            "kind": "recovery",
            "minutes": 1.5,
            "zone": 1
          }
        },
        {
          "kind": "cooldown",
          "minutes": 10,
          "zone": 1
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-run-long",
      "folder_id": "f-run",
      "sport": "run",
      "name": "Long Run",
      "lang": "en",
      "purpose": "Easy pace, time on the feet.",
      "rider_notes": "Easy from the first step: if you can't talk, slow down. Take a drink, and something to eat past the hour.",
      "coach_notes": "Length before pace. A long run that ends much slower than it began was too long for now. Use it on the long day. Next: more time in small steps, as long as the last one was easy to absorb.",
      "steps": [
        {
          "kind": "warmup",
          "minutes": 10,
          "zone": 1
        },
        {
          "kind": "steady",
          "minutes": 70,
          "zone": 2
        },
        {
          "kind": "cooldown",
          "minutes": 10,
          "zone": 1
        }
      ],
      "exercises": [],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-gym",
      "folder_id": "f-gym",
      "sport": "strength",
      "name": "Gym · Legs and Core",
      "lang": "en",
      "purpose": "Leg strength and a steady trunk.",
      "rider_notes": "Warm up with 5 minutes of easy movement and two light sets of squats. Every set ends with two good reps left: clean technique matters more than the load.",
      "coach_notes": "Loads are the rider's own: none are set here. It is the hardest session to fit beside key rides, so place it where the legs may be tired the next day. Use it through Base and Build; leave it out in race week. Next: more load once every set is clean with two reps left.",
      "steps": [],
      "exercises": [
        {
          "name": "Back squat",
          "sets": 3,
          "reps": 8,
          "rest_s": 150,
          "notes": "Two reps left at the end of each set"
        },
        {
          "name": "Romanian deadlift",
          "sets": 3,
          "reps": 8,
          "rest_s": 120
        },
        {
          "name": "Bulgarian split squat",
          "sets": 3,
          "reps": 8,
          "rest_s": 90,
          "notes": "Each leg"
        },
        {
          "name": "Calf raise",
          "sets": 3,
          "reps": 12,
          "rest_s": 60
        },
        {
          "name": "Plank",
          "sets": 3,
          "seconds": 45,
          "rest_s": 45
        },
        {
          "name": "Side plank",
          "sets": 3,
          "seconds": 30,
          "rest_s": 30,
          "notes": "Each side"
        }
      ],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    },
    {
      "id": "w-core",
      "folder_id": "f-gym",
      "sport": "strength",
      "name": "Core at Home",
      "lang": "en",
      "purpose": "A still trunk under hard legs.",
      "rider_notes": "Slow and controlled, on a mat, no equipment. Stop a set when the position goes, not when the count is done.",
      "coach_notes": "It fits any day, also after a ride. Little and often does more than hard for a month. Use it all year. Next: longer holds before more sets; then single-leg versions.",
      "steps": [],
      "exercises": [
        {
          "name": "Dead bug",
          "sets": 3,
          "reps": 10,
          "rest_s": 30,
          "notes": "Each side, slow"
        },
        {
          "name": "Glute bridge",
          "sets": 3,
          "reps": 12,
          "rest_s": 30
        },
        {
          "name": "Bird dog",
          "sets": 3,
          "reps": 8,
          "rest_s": 30,
          "notes": "Each side"
        },
        {
          "name": "Side plank",
          "sets": 3,
          "seconds": 30,
          "rest_s": 30,
          "notes": "Each side"
        },
        {
          "name": "Plank",
          "sets": 3,
          "seconds": 45,
          "rest_s": 45
        }
      ],
      "videos": [],
      "source": {
        "kind": "lucy"
      },
      "updated_at": "2026-12-18",
      "used": 0,
      "translations": {}
    }
  ]
};
