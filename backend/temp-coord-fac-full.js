import mongoose from "mongoose";

const uri = "mongodb://kphcipfce_db_user:kX3IRylp86i9jzpW@ac-osrtlmc-shard-00-00.1aseqbm.mongodb.net:27017,ac-osrtlmc-shard-00-01.1aseqbm.mongodb.net:27017,ac-osrtlmc-shard-00-02.1aseqbm.mongodb.net:27017/nexa_serve?ssl=true&replicaSet=atlas-4c2tzw-shard-0&authSource=admin&appName=Cluster0";

const pipeline = [
  {
    $lookup: {
      from: "coordinatoractivityrecords",
      let: { districtId: "$_id" },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ["$district", "$$districtId"] },
            activityType: { $in: ["SEA/SH", "Environmental awareness & HCWM"] }
          }
        },
        {
          $lookup: {
            from: "facilities",
            localField: "facility",
            foreignField: "_id",
            as: "facilityDoc"
          }
        },
        { $unwind: { path: "$facilityDoc", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: "$submittedBy",
            totalSessions: { $sum: 1 },
            seaShSessions: { $sum: { $cond: [{ $eq: ["$activityType", "SEA/SH"] }, 1, 0] } },
            hcwmSessions: { $sum: { $cond: [{ $eq: ["$activityType", "Environmental awareness & HCWM"] }, 1, 0] } },
            rawSeaShFacilities: {
              $addToSet: {
                $cond: [
                  { $eq: ["$activityType", "SEA/SH"] },
                  { $ifNull: ["$facilityDoc.name", "Unknown Facility"] },
                  null
                ]
              }
            },
            rawHcwmFacilities: {
              $addToSet: {
                $cond: [
                  { $eq: ["$activityType", "Environmental awareness & HCWM"] },
                  { $ifNull: ["$facilityDoc.name", "Unknown Facility"] },
                  null
                ]
              }
            },
            allFacilitiesCovered: { $addToSet: { $ifNull: ["$facilityDoc.name", "Unknown Facility"] } }
          }
        },
        {
          $addFields: {
            seaShFacilitiesCovered: { $setDifference: ["$rawSeaShFacilities", [null]] },
            hcwmFacilitiesCovered: { $setDifference: ["$rawHcwmFacilities", [null]] }
          }
        },
        {
          $lookup: {
            from: "members",
            localField: "_id",
            foreignField: "_id",
            as: "coordInfo"
          }
        },
        { $unwind: { path: "$coordInfo", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            coordinatorName: { $ifNull: ["$coordInfo.name", "Unknown Coordinator"] },
            coordinatorEmail: "$coordInfo.email",
            totalSessions: 1,
            seaShSessions: 1,
            seaShFacilitiesCount: { $size: "$seaShFacilitiesCovered" },
            seaShFacilitiesCovered: { $sortArray: { input: "$seaShFacilitiesCovered", sortBy: 1 } },
            hcwmSessions: 1,
            hcwmFacilitiesCount: { $size: "$hcwmFacilitiesCovered" },
            hcwmFacilitiesCovered: { $sortArray: { input: "$hcwmFacilitiesCovered", sortBy: 1 } },
            totalUniqueFacilitiesCovered: { $size: "$allFacilitiesCovered" },
            allFacilitiesCovered: { $sortArray: { input: "$allFacilitiesCovered", sortBy: 1 } }
          }
        },
        { $sort: { totalSessions: -1, coordinatorName: 1 } }
      ],
      as: "coordinators"
    }
  },
  {
    $project: {
      _id: 0,
      districtName: "$name",
      districtTotalSessions: { $sum: "$coordinators.totalSessions" },
      districtSeaShSessions: { $sum: "$coordinators.seaShSessions" },
      districtHcwmSessions: { $sum: "$coordinators.hcwmSessions" },
      districtUniqueFacilitiesCovered: {
        $size: {
          $reduce: {
            input: "$coordinators.allFacilitiesCovered",
            initialValue: [],
            in: { $setUnion: ["$$value", "$$this"] }
          }
        }
      },
      coordinators: 1
    }
  },
  { $sort: { districtName: 1 } }
];

async function main() {
  await mongoose.connect(uri);
  const res = await mongoose.connection.db.collection("districts").aggregate(pipeline).toArray();
  console.log(JSON.stringify(res, null, 2));
  await mongoose.disconnect();
}
main();
