db.districts.aggregate([
  {$match: {name: {$in: ["Haripur", "Nowshera", "Peshawar", "Swabi"]}}},
  {
    $lookup: {
      from: "activityrecords",
      let: {d: "$_id"},
      pipeline: [
        {$match: {$expr: {$eq: ["$district", "$$d"]}, dateTime: {$gte: ISODate("2026-09-06T19:00:00.000Z"), $lt: ISODate("2026-12-17T19:00:00.000Z")}}},
        {
          $group: {
            _id: "$activityType",
            sessions: {$sum: 1},
            male: {$sum: {$ifNull: ["$maleAttendees", 0]}},
            female: {$sum: {$ifNull: ["$femaleAttendees", 0]}}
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
        {$match: {$expr: {$eq: ["$district", "$$d"]}, dateTime: {$gte: ISODate("2026-09-06T19:00:00.000Z"), $lt: ISODate("2026-12-17T19:00:00.000Z")}}},
        {
          $group: {
            _id: "$activityType",
            sessions: {$sum: 1},
            male: {$sum: {$ifNull: ["$maleAttendees", 0]}},
            female: {$sum: {$ifNull: ["$femaleAttendees", 0]}}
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
        {$match: {$expr: {$eq: ["$district", "$$d"]}, dateTime: {$gte: ISODate("2026-09-06T19:00:00.000Z"), $lt: ISODate("2026-12-17T19:00:00.000Z")}}},
        {
          $facet: {
            totals: [
              {
                $group: {
                  _id: null,
                  sessions: {$sum: 1},
                  coordinationMeetings: {$sum: {$cond: [{$eq: ["$activityType", "Coordination meeting"]}, 1, 0]}},
                  capacityBuilding: {$sum: {$cond: [{$eq: ["$activityType", "GRM capacity building of PCMC & HMC"]}, 1, 0]}},
                  healthFacilities: {$addToSet: "$facility"},
                  male: {$sum: {$ifNull: ["$maleAttendees", 0]}},
                  female: {$sum: {$ifNull: ["$femaleAttendees", 0]}}
                }
              }
            ],
            byMonth: [
              {
                $group: {
                  _id: {
                    y: {$year: {date: "$dateTime", timezone: "Asia/Karachi"}},
                    m: {$month: {date: "$dateTime", timezone: "Asia/Karachi"}}
                  },
                  sessions: {$sum: 1}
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
                  sessions: "$sessions"
                }
              }
            ]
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
      pipeline: [{$match: {$expr: {$eq: ["$district", "$$d"]}, dateTime: {$gte: ISODate("2026-09-06T19:00:00.000Z"), $lt: ISODate("2026-12-17T19:00:00.000Z")}}}, {$count: "n"}],
      as: "mon"
    }
  },
  {$set: {grmTotals: {$ifNull: [{$first: {$first: "$grm.totals"}}, {}]}, grmByMonth: {$ifNull: [{$first: "$grm.byMonth"}, []]}}},
  {
    $project: {
      _id: 0,
      district: "$name",
      community: {
        $sum: {
          $map: {input: {$filter: {input: "$mob", cond: {$eq: ["$$this._id", "Community engagement session"]}}}, in: "$$this.sessions"}
        }
      },
      wash: {
        $sum: {
          $map: {
            input: {$filter: {input: "$mob", cond: {$eq: ["$$this._id", "Wash and health hygiene in schools"]}}},
            in: "$$this.sessions"
          }
        }
      },
      bcc: {
        $sum: {
          $map: {
            input: {$filter: {input: "$mob", cond: {$eq: ["$$this._id", "Behavioural change and communication campaign"]}}},
            in: "$$this.sessions"
          }
        }
      },
      seaSh: {$sum: {$map: {input: {$filter: {input: "$coord", cond: {$eq: ["$$this._id", "SEA/SH"]}}}, in: "$$this.sessions"}}},
      hcwm: {
        $sum: {
          $map: {
            input: {$filter: {input: "$coord", cond: {$eq: ["$$this._id", "Environmental awareness & HCWM"]}}},
            in: "$$this.sessions"
          }
        }
      },
      grm: {$ifNull: ["$grmTotals.sessions", 0]},
      male: {$add: [{$sum: "$mob.male"}, {$sum: "$coord.male"}, {$ifNull: ["$grmTotals.male", 0]}]},
      female: {$add: [{$sum: "$mob.female"}, {$sum: "$coord.female"}, {$ifNull: ["$grmTotals.female", 0]}]},
      monitoringVisits: {$ifNull: [{$first: "$mon.n"}, 0]},
      grmDetail: {
        byMonth: "$grmByMonth",
        totalSessions: {$ifNull: ["$grmTotals.sessions", 0]},
        coordinationMeetings: {$ifNull: ["$grmTotals.coordinationMeetings", 0]},
        capacityBuilding: {$ifNull: ["$grmTotals.capacityBuilding", 0]},
        healthFacilitiesReached: {$size: {$ifNull: ["$grmTotals.healthFacilities", []]}},
        participants: {$add: [{$ifNull: ["$grmTotals.male", 0]}, {$ifNull: ["$grmTotals.female", 0]}]}
      }
    }
  },
  {
    $set: {
      totalSessions: {$add: ["$community", "$wash", "$bcc", "$seaSh", "$hcwm", "$grm"]},
      totalParticipants: {$add: ["$male", "$female"]}
    }
  },
  {$sort: {district: 1}},
  {
    $group: {
      _id: null,
      districts: {$push: "$$ROOT"},
      community: {$sum: "$community"},
      wash: {$sum: "$wash"},
      bcc: {$sum: "$bcc"},
      seaSh: {$sum: "$seaSh"},
      hcwm: {$sum: "$hcwm"},
      grm: {$sum: "$grm"},
      totalSessions: {$sum: "$totalSessions"},
      male: {$sum: "$male"},
      female: {$sum: "$female"},
      totalParticipants: {$sum: "$totalParticipants"},
      monitoringVisits: {$sum: "$monitoringVisits"},
      grmHFs: {$sum: "$grmDetail.healthFacilitiesReached"},
      grmParticipants: {$sum: "$grmDetail.participants"},
      grmCoordination: {$sum: "$grmDetail.coordinationMeetings"},
      grmCapacity: {$sum: "$grmDetail.capacityBuilding"}
    }
  },
  {
    $project: {
      _id: 0,
      title: "Community Engagement Activities Progress",
      period: {from: "7 September 2026", to: "17 December 2026"},
      slide2_kpis: {
        totalSessions: "$totalSessions",
        totalParticipants: "$totalParticipants",
        maleParticipants: "$male",
        malePct: {
          $cond: [{$gt: ["$totalParticipants", 0]}, {$round: [{$multiply: [{$divide: ["$male", "$totalParticipants"]}, 100]}, 1]}, 0]
        },
        femaleParticipants: "$female",
        femalePct: {
          $cond: [{$gt: ["$totalParticipants", 0]}, {$round: [{$multiply: [{$divide: ["$female", "$totalParticipants"]}, 100]}, 1]}, 0]
        },
        monitoringVisitsByDistrictCoordinators: "$monitoringVisits"
      },
      slide2_districtTable: {
        rows: {
          $map: {
            input: "$districts",
            as: "r",
            in: {
              district: "$$r.district",
              community: "$$r.community",
              wash: "$$r.wash",
              bcc: "$$r.bcc",
              seaSh: "$$r.seaSh",
              hcwm: "$$r.hcwm",
              grm: "$$r.grm",
              totalSessions: "$$r.totalSessions",
              male: "$$r.male",
              female: "$$r.female",
              totalParticipants: "$$r.totalParticipants"
            }
          }
        },
        total: {
          community: "$community",
          wash: "$wash",
          bcc: "$bcc",
          seaSh: "$seaSh",
          hcwm: "$hcwm",
          grm: "$grm",
          totalSessions: "$totalSessions",
          male: "$male",
          female: "$female",
          totalParticipants: "$totalParticipants"
        }
      },
      slide3_grm: {
        cards: {grcSessions: "$grm", healthFacilitiesVisited: "$grmHFs", participants: "$grmParticipants"},
        rows: {
          $map: {
            input: "$districts",
            as: "r",
            in: {
              district: "$$r.district",
              byMonth: "$$r.grmDetail.byMonth",
              totalSessions: "$$r.grmDetail.totalSessions",
              coordinationMeetings: "$$r.grmDetail.coordinationMeetings",
              capacityBuilding: "$$r.grmDetail.capacityBuilding",
              hfsReached: "$$r.grmDetail.healthFacilitiesReached",
              participants: "$$r.grmDetail.participants"
            }
          }
        },
        total: {
          totalSessions: "$grm",
          coordinationMeetings: "$grmCoordination",
          capacityBuilding: "$grmCapacity",
          hfsReached: "$grmHFs",
          participants: "$grmParticipants"
        }
      },
      slide4_targetsVsAchievements: {
        rows: [
          {
            theme: {$literal: "1. Community Engagement Sessions"},
            plannedTarget: {$literal: 5400},
            achieved: "$community",
            achievementPct: {$round: [{$multiply: [{$divide: ["$community", 5400]}, 100]}, 1]},
            balance: {$max: [0, {$subtract: [5400, "$community"]}]}
          },
          {
            theme: {$literal: "2. School WASH & Health Sessions"},
            plannedTarget: {$literal: 4320},
            achieved: "$wash",
            achievementPct: {$round: [{$multiply: [{$divide: ["$wash", 4320]}, 100]}, 1]},
            balance: {$max: [0, {$subtract: [4320, "$wash"]}]}
          },
          {
            theme: {$literal: "3. SEA/SH Awareness Sessions"},
            plannedTarget: {$literal: 200},
            achieved: "$seaSh",
            achievementPct: {$round: [{$multiply: [{$divide: ["$seaSh", 200]}, 100]}, 1]},
            balance: {$max: [0, {$subtract: [200, "$seaSh"]}]}
          },
          {
            theme: {$literal: "4. Environmental Awareness & HCWM"},
            plannedTarget: {$literal: 180},
            achieved: "$hcwm",
            achievementPct: {$round: [{$multiply: [{$divide: ["$hcwm", 180]}, 100]}, 1]},
            balance: {$max: [0, {$subtract: [180, "$hcwm"]}]}
          },
          {
            theme: {$literal: "5. BCC Campaigns"},
            plannedTarget: {$literal: 360},
            achieved: "$bcc",
            achievementPct: {$round: [{$multiply: [{$divide: ["$bcc", 360]}, 100]}, 1]},
            balance: {$max: [0, {$subtract: [360, "$bcc"]}]}
          },
          {
            theme: {$literal: "GRM / GRC capacity building sessions"},
            plannedTarget: {$literal: 200},
            achieved: "$grm",
            achievementPct: {$round: [{$multiply: [{$divide: ["$grm", 200]}, 100]}, 1]},
            balance: {$max: [0, {$subtract: [200, "$grm"]}]}
          }
        ],
        total: {
          plannedTarget: {$literal: 10660},
          achieved: {$add: ["$community", "$wash", "$seaSh", "$hcwm", "$bcc", "$grm"]},
          achievementPct: {
            $round: [{$multiply: [{$divide: [{$add: ["$community", "$wash", "$seaSh", "$hcwm", "$bcc", "$grm"]}, 10660]}, 100]}, 1]
          },
          balance: {
            $add: [
              {$max: [0, {$subtract: [5400, "$community"]}]},
              {$max: [0, {$subtract: [4320, "$wash"]}]},
              {$max: [0, {$subtract: [200, "$seaSh"]}]},
              {$max: [0, {$subtract: [180, "$hcwm"]}]},
              {$max: [0, {$subtract: [360, "$bcc"]}]},
              {$max: [0, {$subtract: [200, "$grm"]}]}
            ]
          }
        }
      },
      districts: "$districts"
    }
  }
])
