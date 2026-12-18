// District-wise Session Report — ONE aggregation, ONE output document.
// Reproduces every data table in "Report Sep-Nov Mr. Mukhtyar.docx":
//   overallSummary + grandTotalsAllDistricts at the top, then districts[] (Haripur, Nowshera,
//   Peshawar, Swabi), each with: summary, communityEngagement, washInSchools, bccCampaign, seaSh,
//   hcwm, grmActivities, monitoringVisits — each as { months: [...], total: {...} }.
//
// Read-only. Runs on the "districts" collection:
//   mongosh "<MONGO_URI>" --quiet --file backend/scripts/district-report-aggregation.mongodb.js
// Compass / Atlas: open the "districts" collection → Aggregations → Text, paste the pipeline
// array below, and replace FROM / TO / FROM_LABEL / TO_LABEL with the values set here.
//
// Dates are each record's scheduled activity date (dateTime), grouped by Pakistan time.
// FROM is inclusive, TO is exclusive — 2026-12-15T19:00:00Z is 00:00 on 16 Dec PKT, so
// 15 Dec is fully included. All statuses (submitted, verified, flagged) are counted.

// ─── PERIOD ────────────────────────────────────────────────────────────────
const FROM = ISODate("2026-09-06T19:00:00.000Z"); // 7 Sep 2026, 00:00 PKT
const TO = ISODate("2026-12-15T19:00:00.000Z");   // up to and including 15 Dec 2026 (PKT)
const FROM_LABEL = "7 September 2026";
const TO_LABEL = "15 December 2026";
// ───────────────────────────────────────────────────────────────────────────

const result = db.getCollection("districts").aggregate([
  {$match: {name: {$in: ["Haripur", "Nowshera", "Peshawar", "Swabi"]}}},
  {
    $lookup: {
      from: "activityrecords",
      let: {d: "$_id"},
      pipeline: [
        {$match: {$expr: {$eq: ["$district", "$$d"]}, dateTime: {$gte: FROM, $lt: TO}}},
        {
          $facet: {
            communityEngagement: [
              {$match: {activityType: "Community engagement session"}},
              {
                $group: {
                  _id: {
                    y: {$year: {date: "$dateTime", timezone: "Asia/Karachi"}},
                    m: {$month: {date: "$dateTime", timezone: "Asia/Karachi"}}
                  },
                  sessions: {$sum: 1},
                  male: {$sum: {$ifNull: ["$maleAttendees", 0]}},
                  female: {$sum: {$ifNull: ["$femaleAttendees", 0]}}
                }
              },
              {$sort: {"_id.y":1, "_id.m":1}},
              {
                $project: {
                  _id: 0,
                  month: {
                    $concat: [
                      {
                        $arrayElemAt: [
                          [
                            "January",
                            "February",
                            "March",
                            "April",
                            "May",
                            "June",
                            "July",
                            "August",
                            "September",
                            "October",
                            "November",
                            "December"
                          ],
                          {$subtract: ["$_id.m", 1]}
                        ]
                      },
                      " ",
                      {$toString: "$_id.y"}
                    ]
                  },
                  sessions: "$sessions",
                  totalParticipants: {$add: ["$male", "$female"]},
                  male: "$male",
                  female: "$female"
                }
              }
            ],
            washInSchools: [
              {$match: {activityType: "Wash and health hygiene in schools"}},
              {
                $group: {
                  _id: {
                    y: {$year: {date: "$dateTime", timezone: "Asia/Karachi"}},
                    m: {$month: {date: "$dateTime", timezone: "Asia/Karachi"}}
                  },
                  sessions: {$sum: 1},
                  male: {$sum: {$ifNull: ["$maleAttendees", 0]}},
                  female: {$sum: {$ifNull: ["$femaleAttendees", 0]}}
                }
              },
              {$sort: {"_id.y":1, "_id.m":1}},
              {
                $project: {
                  _id: 0,
                  month: {
                    $concat: [
                      {
                        $arrayElemAt: [
                          [
                            "January",
                            "February",
                            "March",
                            "April",
                            "May",
                            "June",
                            "July",
                            "August",
                            "September",
                            "October",
                            "November",
                            "December"
                          ],
                          {$subtract: ["$_id.m", 1]}
                        ]
                      },
                      " ",
                      {$toString: "$_id.y"}
                    ]
                  },
                  sessions: "$sessions",
                  totalParticipants: {$add: ["$male", "$female"]},
                  male: "$male",
                  female: "$female"
                }
              }
            ],
            bccCampaign: [
              {$match: {activityType: "Behavioural change and communication campaign"}},
              {
                $group: {
                  _id: {
                    y: {$year: {date: "$dateTime", timezone: "Asia/Karachi"}},
                    m: {$month: {date: "$dateTime", timezone: "Asia/Karachi"}}
                  },
                  sessions: {$sum: 1},
                  male: {$sum: {$ifNull: ["$maleAttendees", 0]}},
                  female: {$sum: {$ifNull: ["$femaleAttendees", 0]}}
                }
              },
              {$sort: {"_id.y":1, "_id.m":1}},
              {
                $project: {
                  _id: 0,
                  month: {
                    $concat: [
                      {
                        $arrayElemAt: [
                          [
                            "January",
                            "February",
                            "March",
                            "April",
                            "May",
                            "June",
                            "July",
                            "August",
                            "September",
                            "October",
                            "November",
                            "December"
                          ],
                          {$subtract: ["$_id.m", 1]}
                        ]
                      },
                      " ",
                      {$toString: "$_id.y"}
                    ]
                  },
                  sessions: "$sessions",
                  totalParticipants: {$add: ["$male", "$female"]},
                  male: "$male",
                  female: "$female"
                }
              }
            ]
          }
        }
      ],
      as: "mob"
    }
  },
  {
    $lookup: {
      from: "coordinatoractivityrecords",
      let: {d: "$_id"},
      pipeline: [
        {$match: {$expr: {$eq: ["$district", "$$d"]}, dateTime: {$gte: FROM, $lt: TO}}},
        {
          $facet: {
            seaSh: [
              {$match: {activityType: "SEA/SH"}},
              {
                $group: {
                  _id: {
                    y: {$year: {date: "$dateTime", timezone: "Asia/Karachi"}},
                    m: {$month: {date: "$dateTime", timezone: "Asia/Karachi"}}
                  },
                  sessions: {$sum: 1},
                  male: {$sum: {$ifNull: ["$maleAttendees", 0]}},
                  female: {$sum: {$ifNull: ["$femaleAttendees", 0]}}
                }
              },
              {$sort: {"_id.y":1, "_id.m":1}},
              {
                $project: {
                  _id: 0,
                  month: {
                    $concat: [
                      {
                        $arrayElemAt: [
                          [
                            "January",
                            "February",
                            "March",
                            "April",
                            "May",
                            "June",
                            "July",
                            "August",
                            "September",
                            "October",
                            "November",
                            "December"
                          ],
                          {$subtract: ["$_id.m", 1]}
                        ]
                      },
                      " ",
                      {$toString: "$_id.y"}
                    ]
                  },
                  sessions: "$sessions",
                  totalParticipants: {$add: ["$male", "$female"]},
                  male: "$male",
                  female: "$female"
                }
              }
            ],
            hcwm: [
              {$match: {activityType: "Environmental awareness & HCWM"}},
              {
                $group: {
                  _id: {
                    y: {$year: {date: "$dateTime", timezone: "Asia/Karachi"}},
                    m: {$month: {date: "$dateTime", timezone: "Asia/Karachi"}}
                  },
                  sessions: {$sum: 1},
                  male: {$sum: {$ifNull: ["$maleAttendees", 0]}},
                  female: {$sum: {$ifNull: ["$femaleAttendees", 0]}}
                }
              },
              {$sort: {"_id.y":1, "_id.m":1}},
              {
                $project: {
                  _id: 0,
                  month: {
                    $concat: [
                      {
                        $arrayElemAt: [
                          [
                            "January",
                            "February",
                            "March",
                            "April",
                            "May",
                            "June",
                            "July",
                            "August",
                            "September",
                            "October",
                            "November",
                            "December"
                          ],
                          {$subtract: ["$_id.m", 1]}
                        ]
                      },
                      " ",
                      {$toString: "$_id.y"}
                    ]
                  },
                  sessions: "$sessions",
                  totalParticipants: {$add: ["$male", "$female"]},
                  male: "$male",
                  female: "$female"
                }
              }
            ]
          }
        }
      ],
      as: "coord"
    }
  },
  {
    $lookup: {
      from: "grmactivityrecords",
      let: {d: "$_id"},
      pipeline: [
        {$match: {$expr: {$eq: ["$district", "$$d"]}, dateTime: {$gte: FROM, $lt: TO}}},
        {
          $group: {
            _id: {
              y: {$year: {date: "$dateTime", timezone: "Asia/Karachi"}},
              m: {$month: {date: "$dateTime", timezone: "Asia/Karachi"}}
            },
            sessions: {$sum: 1},
            coordinationMeetings: {$sum: {$cond: [{$eq: ["$activityType", "Coordination meeting"]}, 1, 0]}},
            capacityBuilding: {$sum: {$cond: [{$eq: ["$activityType", "GRM capacity building of PCMC & HMC"]}, 1, 0]}},
            male: {$sum: {$ifNull: ["$maleAttendees", 0]}},
            female: {$sum: {$ifNull: ["$femaleAttendees", 0]}}
          }
        },
        {$sort: {"_id.y":1, "_id.m":1}},
        {
          $project: {
            _id: 0,
            month: {
              $concat: [
                {
                  $arrayElemAt: [
                    [
                      "January",
                      "February",
                      "March",
                      "April",
                      "May",
                      "June",
                      "July",
                      "August",
                      "September",
                      "October",
                      "November",
                      "December"
                    ],
                    {$subtract: ["$_id.m", 1]}
                  ]
                },
                " ",
                {$toString: "$_id.y"}
              ]
            },
            sessions: "$sessions",
            coordinationMeetings: "$coordinationMeetings",
            capacityBuilding: "$capacityBuilding",
            totalParticipants: {$add: ["$male", "$female"]},
            male: "$male",
            female: "$female"
          }
        }
      ],
      as: "grm"
    }
  },
  {
    $lookup: {
      from: "monitoringvisits",
      let: {d: "$_id"},
      pipeline: [
        {$match: {$expr: {$eq: ["$district", "$$d"]}, dateTime: {$gte: FROM, $lt: TO}}},
        {
          $group: {
            _id: {
              y: {$year: {date: "$dateTime", timezone: "Asia/Karachi"}},
              m: {$month: {date: "$dateTime", timezone: "Asia/Karachi"}}
            },
            visits: {$sum: 1},
            Excellent: {$sum: {$cond: [{$eq: ["$overallRating", "Excellent"]}, 1, 0]}},
            Good: {$sum: {$cond: [{$eq: ["$overallRating", "Good"]}, 1, 0]}},
            Satisfactory: {$sum: {$cond: [{$eq: ["$overallRating", "Satisfactory"]}, 1, 0]}},
            "Needs Improvement": {$sum: {$cond: [{$eq: ["$overallRating", "Needs Improvement"]}, 1, 0]}},
            Poor: {$sum: {$cond: [{$eq: ["$overallRating", "Poor"]}, 1, 0]}}
          }
        },
        {$sort: {"_id.y":1, "_id.m":1}},
        {
          $project: {
            _id: 0,
            month: {
              $concat: [
                {
                  $arrayElemAt: [
                    [
                      "January",
                      "February",
                      "March",
                      "April",
                      "May",
                      "June",
                      "July",
                      "August",
                      "September",
                      "October",
                      "November",
                      "December"
                    ],
                    {$subtract: ["$_id.m", 1]}
                  ]
                },
                " ",
                {$toString: "$_id.y"}
              ]
            },
            visits: "$visits",
            Excellent: "$Excellent",
            Good: "$Good",
            Satisfactory: "$Satisfactory",
            "Needs Improvement": "$Needs Improvement",
            Poor: "$Poor"
          }
        }
      ],
      as: "mon"
    }
  },
  {$set: {mob: {$first: "$mob"}, coord: {$first: "$coord"}}},
  {
    $project: {
      _id: 0,
      district: "$name",
      communityEngagement: {
        months: "$mob.communityEngagement",
        total: {
          sessions: {$sum: "$mob.communityEngagement.sessions"},
          totalParticipants: {$sum: "$mob.communityEngagement.totalParticipants"},
          male: {$sum: "$mob.communityEngagement.male"},
          female: {$sum: "$mob.communityEngagement.female"}
        }
      },
      washInSchools: {
        months: "$mob.washInSchools",
        total: {
          sessions: {$sum: "$mob.washInSchools.sessions"},
          totalParticipants: {$sum: "$mob.washInSchools.totalParticipants"},
          male: {$sum: "$mob.washInSchools.male"},
          female: {$sum: "$mob.washInSchools.female"}
        }
      },
      bccCampaign: {
        months: "$mob.bccCampaign",
        total: {
          sessions: {$sum: "$mob.bccCampaign.sessions"},
          totalParticipants: {$sum: "$mob.bccCampaign.totalParticipants"},
          male: {$sum: "$mob.bccCampaign.male"},
          female: {$sum: "$mob.bccCampaign.female"}
        }
      },
      seaSh: {
        months: "$coord.seaSh",
        total: {
          sessions: {$sum: "$coord.seaSh.sessions"},
          totalParticipants: {$sum: "$coord.seaSh.totalParticipants"},
          male: {$sum: "$coord.seaSh.male"},
          female: {$sum: "$coord.seaSh.female"}
        }
      },
      hcwm: {
        months: "$coord.hcwm",
        total: {
          sessions: {$sum: "$coord.hcwm.sessions"},
          totalParticipants: {$sum: "$coord.hcwm.totalParticipants"},
          male: {$sum: "$coord.hcwm.male"},
          female: {$sum: "$coord.hcwm.female"}
        }
      },
      grmActivities: {
        months: "$grm",
        total: {
          sessions: {$sum: "$grm.sessions"},
          coordinationMeetings: {$sum: "$grm.coordinationMeetings"},
          capacityBuilding: {$sum: "$grm.capacityBuilding"},
          totalParticipants: {$sum: "$grm.totalParticipants"},
          male: {$sum: "$grm.male"},
          female: {$sum: "$grm.female"}
        }
      },
      monitoringVisits: {
        months: "$mon",
        total: {
          visits: {$sum: "$mon.visits"},
          Excellent: {$sum: "$mon.Excellent"},
          Good: {$sum: "$mon.Good"},
          Satisfactory: {$sum: "$mon.Satisfactory"},
          "Needs Improvement": {$sum: "$mon.Needs Improvement"},
          Poor: {$sum: "$mon.Poor"}
        }
      }
    }
  },
  {
    $set: {
      summary: {
        community: "$communityEngagement.total.sessions",
        wash: "$washInSchools.total.sessions",
        bcc: "$bccCampaign.total.sessions",
        seaSh: "$seaSh.total.sessions",
        hcwm: "$hcwm.total.sessions",
        grm: "$grmActivities.total.sessions",
        totalSessions: {
          $add: [
            "$communityEngagement.total.sessions",
            "$washInSchools.total.sessions",
            "$bccCampaign.total.sessions",
            "$seaSh.total.sessions",
            "$hcwm.total.sessions",
            "$grmActivities.total.sessions"
          ]
        },
        totalParticipants: {
          $add: [
            "$communityEngagement.total.totalParticipants",
            "$washInSchools.total.totalParticipants",
            "$bccCampaign.total.totalParticipants",
            "$seaSh.total.totalParticipants",
            "$hcwm.total.totalParticipants",
            "$grmActivities.total.totalParticipants"
          ]
        },
        male: {
          $add: [
            "$communityEngagement.total.male",
            "$washInSchools.total.male",
            "$bccCampaign.total.male",
            "$seaSh.total.male",
            "$hcwm.total.male",
            "$grmActivities.total.male"
          ]
        },
        female: {
          $add: [
            "$communityEngagement.total.female",
            "$washInSchools.total.female",
            "$bccCampaign.total.female",
            "$seaSh.total.female",
            "$hcwm.total.female",
            "$grmActivities.total.female"
          ]
        },
        monitoringVisits: "$monitoringVisits.total.visits"
      }
    }
  },
  {
    $project: {
      district: "$district",
      summary: "$summary",
      communityEngagement: "$communityEngagement",
      washInSchools: "$washInSchools",
      bccCampaign: "$bccCampaign",
      seaSh: "$seaSh",
      hcwm: "$hcwm",
      grmActivities: "$grmActivities",
      monitoringVisits: "$monitoringVisits"
    }
  },
  {$sort: {district: 1}},
  {
    $group: {
      _id: null,
      districts: {$push: "$$ROOT"},
      sum_community: {$sum: "$summary.community"},
      sum_wash: {$sum: "$summary.wash"},
      sum_bcc: {$sum: "$summary.bcc"},
      sum_seaSh: {$sum: "$summary.seaSh"},
      sum_hcwm: {$sum: "$summary.hcwm"},
      sum_grm: {$sum: "$summary.grm"},
      sum_totalSessions: {$sum: "$summary.totalSessions"},
      sum_totalParticipants: {$sum: "$summary.totalParticipants"},
      sum_male: {$sum: "$summary.male"},
      sum_female: {$sum: "$summary.female"},
      sum_monitoringVisits: {$sum: "$summary.monitoringVisits"},
      gt_communityEngagement__sessions: {$sum: "$communityEngagement.total.sessions"},
      gt_communityEngagement__totalParticipants: {$sum: "$communityEngagement.total.totalParticipants"},
      gt_communityEngagement__male: {$sum: "$communityEngagement.total.male"},
      gt_communityEngagement__female: {$sum: "$communityEngagement.total.female"},
      gt_washInSchools__sessions: {$sum: "$washInSchools.total.sessions"},
      gt_washInSchools__totalParticipants: {$sum: "$washInSchools.total.totalParticipants"},
      gt_washInSchools__male: {$sum: "$washInSchools.total.male"},
      gt_washInSchools__female: {$sum: "$washInSchools.total.female"},
      gt_bccCampaign__sessions: {$sum: "$bccCampaign.total.sessions"},
      gt_bccCampaign__totalParticipants: {$sum: "$bccCampaign.total.totalParticipants"},
      gt_bccCampaign__male: {$sum: "$bccCampaign.total.male"},
      gt_bccCampaign__female: {$sum: "$bccCampaign.total.female"},
      gt_seaSh__sessions: {$sum: "$seaSh.total.sessions"},
      gt_seaSh__totalParticipants: {$sum: "$seaSh.total.totalParticipants"},
      gt_seaSh__male: {$sum: "$seaSh.total.male"},
      gt_seaSh__female: {$sum: "$seaSh.total.female"},
      gt_hcwm__sessions: {$sum: "$hcwm.total.sessions"},
      gt_hcwm__totalParticipants: {$sum: "$hcwm.total.totalParticipants"},
      gt_hcwm__male: {$sum: "$hcwm.total.male"},
      gt_hcwm__female: {$sum: "$hcwm.total.female"},
      gt_grmActivities__sessions: {$sum: "$grmActivities.total.sessions"},
      gt_grmActivities__coordinationMeetings: {$sum: "$grmActivities.total.coordinationMeetings"},
      gt_grmActivities__capacityBuilding: {$sum: "$grmActivities.total.capacityBuilding"},
      gt_grmActivities__totalParticipants: {$sum: "$grmActivities.total.totalParticipants"},
      gt_grmActivities__male: {$sum: "$grmActivities.total.male"},
      gt_grmActivities__female: {$sum: "$grmActivities.total.female"},
      gt_monitoringVisits__visits: {$sum: "$monitoringVisits.total.visits"},
      gt_monitoringVisits__Excellent: {$sum: "$monitoringVisits.total.Excellent"},
      gt_monitoringVisits__Good: {$sum: "$monitoringVisits.total.Good"},
      gt_monitoringVisits__Satisfactory: {$sum: "$monitoringVisits.total.Satisfactory"},
      gt_monitoringVisits__Needs_Improvement: {$sum: "$monitoringVisits.total.Needs Improvement"},
      gt_monitoringVisits__Poor: {$sum: "$monitoringVisits.total.Poor"}
    }
  },
  {
    $project: {
      _id: 0,
      report: "District-wise Session Report Summary",
      period: {from: FROM_LABEL, to: TO_LABEL},
      overallSummary: {
        community: "$sum_community",
        wash: "$sum_wash",
        bcc: "$sum_bcc",
        seaSh: "$sum_seaSh",
        hcwm: "$sum_hcwm",
        grm: "$sum_grm",
        totalSessions: "$sum_totalSessions",
        totalParticipants: "$sum_totalParticipants",
        male: "$sum_male",
        female: "$sum_female",
        monitoringVisits: "$sum_monitoringVisits"
      },
      grandTotalsAllDistricts: {
        communityEngagement: {
          sessions: "$gt_communityEngagement__sessions",
          totalParticipants: "$gt_communityEngagement__totalParticipants",
          male: "$gt_communityEngagement__male",
          female: "$gt_communityEngagement__female"
        },
        washInSchools: {
          sessions: "$gt_washInSchools__sessions",
          totalParticipants: "$gt_washInSchools__totalParticipants",
          male: "$gt_washInSchools__male",
          female: "$gt_washInSchools__female"
        },
        bccCampaign: {
          sessions: "$gt_bccCampaign__sessions",
          totalParticipants: "$gt_bccCampaign__totalParticipants",
          male: "$gt_bccCampaign__male",
          female: "$gt_bccCampaign__female"
        },
        seaSh: {
          sessions: "$gt_seaSh__sessions",
          totalParticipants: "$gt_seaSh__totalParticipants",
          male: "$gt_seaSh__male",
          female: "$gt_seaSh__female"
        },
        hcwm: {
          sessions: "$gt_hcwm__sessions",
          totalParticipants: "$gt_hcwm__totalParticipants",
          male: "$gt_hcwm__male",
          female: "$gt_hcwm__female"
        },
        grmActivities: {
          sessions: "$gt_grmActivities__sessions",
          coordinationMeetings: "$gt_grmActivities__coordinationMeetings",
          capacityBuilding: "$gt_grmActivities__capacityBuilding",
          totalParticipants: "$gt_grmActivities__totalParticipants",
          male: "$gt_grmActivities__male",
          female: "$gt_grmActivities__female"
        },
        monitoringVisits: {
          visits: "$gt_monitoringVisits__visits",
          Excellent: "$gt_monitoringVisits__Excellent",
          Good: "$gt_monitoringVisits__Good",
          Satisfactory: "$gt_monitoringVisits__Satisfactory",
          "Needs Improvement": "$gt_monitoringVisits__Needs_Improvement",
          Poor: "$gt_monitoringVisits__Poor"
        }
      },
      districts: "$districts"
    }
  }
]).toArray();

printjson(result[0]);
