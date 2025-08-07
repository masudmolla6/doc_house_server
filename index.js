const express=require("express");
const cors=require("cors");
const jwt=require("jsonwebtoken");
require("dotenv").config();
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const app=express();
const port=process.env.PORT || 5000;



// middleware
app.use(cors());
app.use(express.json());


const uri =`mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.6ygkpv0.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {

    const doctorCollections = client.db("doc-house").collection("doctors");
    const ServiceCollections = client.db("doc-house").collection("services");
    const appointmentCollections = client.db("doc-house").collection("appointments");
    const feedbackCollections = client.db("doc-house").collection("feedbacks");
    const userCollections = client.db("doc-house").collection("users");


    // middlewares
    const verifyToken=async(req, res, next)=>{
        // console.log("Token From Middleware",req.headers.authorization);
        if(!req.headers.authorization){
          return res.status(401).send({ message: "unauthorized access" });
        }

        const token=req.headers.authorization.split(" ")[1];

        jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (error, decoded)=>{
          if(error){
            return res.status(401).send({ message: "unauthorized access" });
          }
          
          req.decoded=decoded;
          next();
        })
    }

    const verifyAdmin=async(req, res, next)=>{
      const email=req.decoded.email;
      const query={email:email};
      const user=await userCollections.findOne(query);
      const isAdmin=user?.role==="admin";
      if(!isAdmin){
        return res.status(403).send({ message: "forbidden access" });
      }
      next();
    }


    // jwt related api
    app.post("/jwt", async(req, res)=>{
      const user=req.body;
      const token = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, {
        expiresIn:"1h"
      });
      res.send({token});
    })

    // users related api
    app.get("/users",verifyToken,verifyAdmin, async(req, res) => {
      const result = await userCollections.find().toArray();
      res.send(result);
    });

    app.get("/users/:email",verifyToken, async(req, res)=>{
      const email=req.params.email;
      console.log(email);
      const query={email:email};
      console.log(query);
      const result=await userCollections.findOne(query);
      console.log(result);
      res.send(result);
    })

    app.get("/users/admin/:email",verifyToken, async(req, res)=>{
      const email=req.params.email;
      if(email!==req.decoded.email){
        return res.status(403).send({ message: "forbidden access" });
      }
      const query={email:email};
      const user=await userCollections.findOne(query);

      let admin=false;
      if(user){
        admin=user?.role==="admin";
      }
      res.send({admin});
    })

    app.post("/users", async (req, res) => {
      const user = req.body;
      const query = { email: user?.email };

      const existingUser = await userCollections.findOne(query);
      if (existingUser) {
        return res.send({
          message: "User Already Exists in The Database",
          insertedId: null,
        });
      }

      const result = await userCollections.insertOne(user);
      res.send(result);
    });

    app.patch("/users/admin/:id",verifyToken, verifyAdmin, async(req, res)=>{
      const id=req.params.id;
      const filter={_id:new ObjectId(id)};
      const updatedDoc={
        $set:{
          role:"admin"
        }
      }
      const result=await userCollections.updateOne(filter, updatedDoc);
      res.send(result);
    })

    app.delete("/users/:id",verifyToken, verifyAdmin, async(req, res)=>{
      const id=req.params.id;
      console.log(id);
      const query={_id:new ObjectId(id)};
      const result=await userCollections.deleteOne(query);
      res.send(result);
    })

    // Doctors Related Api
    app.get("/doctors", async(req, res)=>{
      const result=await doctorCollections.find().toArray();
      res.send(result);
    })

    app.get("/doctors/:id", async(req, res)=>{
      const id=req.params.id;
      const query={_id:new ObjectId(id)};
      const result=await doctorCollections.findOne(query);
      res.send(result);
    })


    // Services Related Api
    app.get("/services", async(req, res)=>{
      const result=await ServiceCollections.find().toArray();
      res.send(result);
    })

    app.get("/services/:id", async(req, res)=>{
      const id=req.params.id;
      const query={_id:new ObjectId(id)};
      const result=await ServiceCollections.findOne(query);
      res.send(result);
    })


    // feedback related api.
    app.get("/feedback", async(req, res)=>{
      const result=await feedbackCollections.find().toArray();
      res.send(result);
    })
    
    app.post("/feedback", async(req, res)=>{
      const feedback=req.body;
      const result=await feedbackCollections.insertOne(feedback);
      res.send(result);
    })

    // appointment related api
    app.post("/appointment", async(req, res)=>{
      const appointment=req.body;
      const result=await appointmentCollections.insertOne(appointment);
      res.send(result);
    })

    app.get("/appointment", async(req, res)=>{
      const result=await appointmentCollections.find().toArray();
      res.send(result);
    })


    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.get("/", async(req, res)=>{
    res.send("Hello World");
})


app.listen(port, ()=>{
    console.log("Doc Server is running from port -> ", port);
})